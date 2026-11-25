import type { Adventurer, BattleStats, GuildRequest } from "@/Types/guild";
import type {
  CombatCapabilities,
  MissionOptions,
  MissionSkillUse,
  MissionStance,
} from "@/Types/mission";
import type { MonsterDefinition } from "@/Types/monster";
import { limitBattleStats } from "./memberBalance";
import { equippedSkills, skillLoadout, skillValue } from "./memberSkills";
import { encounterSkillProfile } from "./monsters";
import { attackPower, selectMemberSkills } from "./tactics";

type Profile = {
  member: Adventurer;
  stats: BattleStats;
  capabilities: CombatCapabilities;
};
const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));
export function evaluateCombat(
  profiles: Profile[],
  request: GuildRequest,
  monster: MonsterDefinition,
  stance: MissionStance,
  options?: MissionOptions,
  environment?: import("@/Types/mission").CombatEnvironment,
) {
  const tactics = options?.tactics ?? "balanced",
    count = Math.max(1, request.encounter?.count ?? 1);
  profiles = profiles.map((p) => ({
    ...p,
    stats: {
      ...p.stats,
      magic: p.stats.magic * (environment?.magicMultiplier ?? 1),
    },
  }));
  const initial = encounterSkillProfile(
    monster,
    count,
    profiles.map((p) => p.member),
  );
  const grounded = profiles.some(
    (p) =>
      p.capabilities.groundingRange > 0 &&
      p.capabilities.groundingRange >= monster.combat.distance,
  );
  const distance = grounded ? 0 : monster.combat.distance;
  const reach = profiles.map((p) => ({
    physical:
      p.capabilities.physicalRange >= distance ||
      (monster.combat.movement === "ground" &&
        p.stats.speed > initial.stats.speed * 1.2),
    magical:
      p.capabilities.magicRange > 0 && p.capabilities.magicRange >= distance,
  }));
  const units = profiles.map((profile, i) => {
    const choice = selectMemberSkills(
      profile.member,
      profile.stats,
      { ...monster, stats: initial.stats },
      count,
      request,
      tactics,
      reach[i],
    );
    const stats = { ...profile.stats };
    for (const [key, value] of Object.entries(
      choice.support?.effects.stats ?? {},
    ))
      stats[key as keyof BattleStats] += value * choice.supportShare;
    return { ...profile, ...choice, stats: limitBattleStats(stats) };
  });
  const shares = new Map(units.map((p) => [p.member.id, p.supportShare]));
  const enemy = encounterSkillProfile(
    monster,
    count,
    units.map((p) => p.member),
    shares,
  );
  for (const unit of units)
    for (const [key, value] of Object.entries(enemy.partyModifiers)) {
      const stat = key as "attack" | "magic" | "speed";
      unit.stats[stat] *=
        1 +
        Math.max(
          -90,
          value * (1 - skillValue(unit.member, "debuffReduction") / 100),
        ) /
          100;
    }
  const skillUses: MissionSkillUse[] = units.map((unit, i) => ({
    memberId: unit.member.id,
    ...skillLoadout(profiles[i].member),
    ...(unit.attack ? { attackId: unit.attack.id } : {}),
    ...(unit.support ? { supportId: unit.support.id } : {}),
    attackShare: unit.attackShare,
    supportShare: unit.supportShare,
  }));
  const power = units.reduce((sum, unit, i) => {
    const family = Math.max(
      0,
      ...equippedSkills(unit.member).map(
        (s) => s.effects.familyDamage?.[monster.family] ?? 0,
      ),
    );
    return (
      sum +
      attackPower(
        unit.stats,
        unit.attack,
        { ...monster, stats: enemy.stats },
        count,
        reach[i],
      ) *
        unit.attackShare *
        (1 + family / 100) *
        { offensive: 1.1, balanced: 1, defensive: 0.9 }[tactics]
    );
  }, 0);
  const totalHp = enemy.stats.hp * count;
  // One bounded encounter assessment. No turns, skill-activation rolls or round loop.
  const exposure = clamp(totalHp / Math.max(1, power * 4), 0.1, 6);
  const cover = Math.min(
    0.35,
    Math.max(
      0,
      ...units
        .filter((p) => p.member.job === "Warrior")
        .map((p) => p.stats.defense),
    ) / 500,
  );
  const losses = units.map((unit, i) => {
    const defense =
      enemy.attackType === "magic" ? unit.stats.resistance : unit.stats.defense;
    const dodge = clamp(
      (enemy.stats.speed + 30) / (unit.stats.speed + 40),
      0.35,
      1.2,
    );
    const ward = Math.max(
      0,
      ...equippedSkills(unit.member).map((s) =>
        s.effects.elementalWard?.element === monster.element
          ? s.effects.elementalWard.percent
          : 0,
      ),
    );
    const reduction =
      skillValue(unit.member, "damageReduction") * unit.supportShare;
    const incoming =
      Math.max(0, enemy.attackPower - defense * 0.65) + enemy.pressure * 2;
    const poison =
      ((unit.stats.hp * enemy.poisonPercent) / 100) *
      Math.max(1, Math.sqrt(count)) *
      (1 - skillValue(unit.member, "poisonReduction") / 100);
    const raw =
      ((incoming * count) / Math.max(1, units.length)) *
        exposure *
        dodge *
        (unit.member.job === "Warrior" ? 1 : 1 - cover) *
        (1 - reduction / 100) *
        (1 - ward / 100) *
        { offensive: 1.15, balanced: 1, defensive: 0.75 }[tactics] *
        { safe: 0.7, balanced: 1, determined: 1.25 }[stance] +
      poison;
    const exposureLoss =
      stance === "safe" && !reach.some((r) => r.physical || r.magical)
        ? Math.min(unit.stats.hp * 0.02, raw)
        : raw;
    return {
      raw: exposureLoss,
      loss: exposureLoss,
      startHp: (unit.stats.hp * unit.member.health) / 100,
      canReach: reach[i].physical || reach[i].magical,
    };
  });
  const healing = units.reduce(
    (sum, p, i) =>
      sum +
      (losses[i].raw < losses[i].startHp
        ? (p.stats.magic * 0.18 * p.capabilities.healing +
            (p.support?.effects.healingFlat ?? 0) +
            p.stats.magic * (p.support?.effects.healingScale ?? 0)) *
          p.supportShare *
          (environment?.healingMultiplier ?? 1)
        : 0),
    0,
  );
  let remaining = healing;
  for (const i of losses
    .map((_, i) => i)
    .sort(
      (a, b) =>
        losses[b].raw / Math.max(1, losses[b].startHp) -
        losses[a].raw / Math.max(1, losses[a].startHp),
    )) {
    if (losses[i].raw >= losses[i].startHp) continue;
    const amount = Math.min(remaining, losses[i].loss);
    losses[i].loss -= amount;
    remaining -= amount;
  }
  const rescue =
    1 -
    Math.min(
      0.65,
      (healing / Math.max(1, ...units.map((p) => p.stats.hp))) * 2,
    );
  const risks = units.map((p, i) => {
    const healthLoss = Math.min(
      p.member.health,
      Math.max(0, Math.ceil((losses[i].loss / p.stats.hp) * 100 - 1e-9)),
    );
    const lethal = p.member.health - healthLoss <= 15;
    return {
      memberId: p.member.id,
      canReach: losses[i].canReach,
      healthLoss,
      critical: lethal,
      deathChance: lethal
        ? Math.min(
            0.85,
            ({ safe: 0.12, balanced: 0.32, determined: 0.6 }[stance] +
              (healthLoss >= p.member.health ? 0.2 : 0)) *
              rescue,
          )
        : 0,
    };
  });
  const peak = Math.max(0, ...risks.map((r) => r.healthLoss));
  const retreated = peak >= { safe: 45, balanced: 72, determined: 95 }[stance];
  const likelySuccess =
    power > 0 &&
    power * 10 * { safe: 0.8, balanced: 1, determined: 1.3 }[stance] >=
      totalHp &&
    !retreated;
  const baseWork = Math.max(0, Math.ceil(request.workDays ?? 1));
  const strained = totalHp / Math.max(1, power * 10) > 0.5;
  const workDays =
    baseWork +
    (tactics === "defensive" && strained
      ? Math.max(1, Math.ceil(baseWork * 0.5))
      : 0);
  return {
    tactics,
    skillUses,
    risks,
    retreated,
    likelySuccess,
    reachCount: losses.filter((r) => r.canReach).length,
    healerCount: units.filter(
      (p) => p.capabilities.healing > 0 || p.support?.effects.healingScale,
    ).length,
    workDays,
    combat: {
      power: Math.round(power * 100) / 100,
      enemyHp: totalHp,
      pressure: enemy.pressure,
      poisonPercent: enemy.poisonPercent,
      notes: enemy.notes,
      enemySkills: enemy.skillIds,
    },
  };
}
