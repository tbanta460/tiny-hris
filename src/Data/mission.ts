import {
  effectiveAttributes,
  wornEquipment,
  equipmentEffects,
} from "./equipment";
import { techniqueStats } from "./memberSkills";
import { teamCertified } from "./memberProgression";
import type {
  Adventurer,
  AdventurerJob,
  GuildEquipment,
  GuildRequest,
} from "@/Types/guild";
import type {
  CombatCapabilities,
  MissionAssessment,
  MissionPlan,
  MissionRecommendation,
  MissionStance,
  RiskLevel,
} from "@/Types/mission";
import type { MonsterDefinition } from "@/Types/monster";
import {
  adventurerBattleStats,
  encounterSkillProfile,
  monsterById,
} from "./monsters";
import { canDeploy, teamReadiness } from "./guildPrototype";

export const stanceLabels: Record<MissionStance, string> = {
  safe: "Prioritize safety",
  balanced: "Balanced",
  determined: "Complete the objective",
};
export const stanceDescriptions: Record<MissionStance, string> = {
  safe: "Withdraw earlier when members are injured.",
  balanced: "Continue while the team can still hold its ground.",
  determined:
    "Fight longer to complete the objective; casualties become more likely.",
};
export const riskLabels: Record<RiskLevel, string> = {
  none: "None detected",
  low: "Low",
  medium: "Moderate",
  high: "High",
};
const kits: Record<AdventurerJob, CombatCapabilities> = {
  Warrior: { physicalRange: 2, magicRange: 0, groundingRange: 0, healing: 0 },
  Archer: { physicalRange: 40, magicRange: 0, groundingRange: 0, healing: 0 },
  Mage: { physicalRange: 2, magicRange: 20, groundingRange: 0, healing: 0 },
  Priest: { physicalRange: 2, magicRange: 12, groundingRange: 0, healing: 1 },
};
export function memberBattleProfile(
  member: Adventurer,
  equipment: GuildEquipment[] = [],
) {
  const attributes = effectiveAttributes(member, equipment);
  const stats = { ...adventurerBattleStats({ ...member, attributes }) };
  for (const [key, value] of Object.entries(techniqueStats(member)))
    stats[key as keyof typeof stats] += value;
  const capabilities = { ...kits[member.job], ...member.combat };
  for (const item of wornEquipment(member, equipment)) {
    const effects = equipmentEffects(item);
    for (const key of Object.keys(
      effects.stats ?? {},
    ) as (keyof typeof stats)[])
      stats[key] += Math.round(
        ((effects.stats![key] ?? 0) * item.condition) / 100,
      );
    for (const key of Object.keys(
      effects.capabilities ?? {},
    ) as (keyof CombatCapabilities)[])
      capabilities[key] = Math.max(
        capabilities[key],
        effects.capabilities![key] ?? 0,
      );
  }
  const conditioning =
    Math.max(0.35, 1 - member.fatigue / 180) * (0.7 + member.mood * 0.003);
  stats.attack = Math.round(stats.attack * conditioning);
  stats.magic = Math.round(stats.magic * conditioning);
  stats.speed = Math.round(
    stats.speed * Math.max(0.4, 1 - member.fatigue / 180),
  );
  return { stats, capabilities, attributes };
}

function recommendations(
  request: GuildRequest,
  override?: MonsterDefinition,
): MissionRecommendation[] {
  const monster =
    override ?? (request.encounter && monsterById(request.encounter.monsterId));
  const medical = !!request.epidemicAction;
  if (!monster) {
    if (request.forestAction === "suppress")
      return [
        {
          job: "Warrior",
          reason: "Strength and endurance for firebreaks and water supply",
        },
        {
          job: "Priest",
          reason: "Healing support and protection from smoke exposure",
        },
        {
          job: "Archer",
          reason: "Observe fire movement and evacuation routes",
        },
      ];
    if (request.epidemicAction === "purify")
      return [
        {
          job: "Priest",

          reason: "Exposure protection and support for medical workers",
        },
        {
          job: "Mage",

          reason: "Arcane knowledge to assist purification",
        },
      ];
    if (medical && request.epidemicAction !== "water")
      return [
        {
          job: "Priest",

          reason: "Handle medicinal ingredients and reduce exposure",
        },
        {
          job: "Archer",

          reason: "Observation and field gathering",
        },
      ];
    return [
      {
        job: request.kind === "escort" ? "Warrior" : "Archer",

        reason:
          request.kind === "escort"
            ? "Protect the party"
            : "Observation and navigation",
      },
      ...(request.kind === "escort"
        ? [
            {
              job: "Archer" as const,

              reason: "Watch the travel route",
            },
          ]
        : []),
    ];
  }
  const target = monster.combat;
  const result: MissionRecommendation[] = [];
  if (target.movement === "flying" || target.distance > 20)
    result.push({
      job: "Archer",

      reason: `Reach targets up to ${target.distance} m`,
    });
  if (
    monster.stats.defense > monster.stats.resistance * 1.5 ||
    (monster.grouping === "Pack" && target.distance <= 20)
  )
    result.push({
      job: "Mage",

      reason:
        monster.stats.defense > monster.stats.resistance * 1.5
          ? "Bypass physical defenses with magic"
          : "Handle groups with area attacks",
    });
  if (result.length < 2)
    result.push({
      job: "Warrior",

      reason: "Absorb attacks and protect vulnerable members",
    });
  result.push({
    job: "Priest",

    reason: "Healing and stabilization for critical members",
  });
  return result;
}

const injuryLevel = (loss: number): RiskLevel =>
  loss === 0 ? "none" : loss < 15 ? "low" : loss < 40 ? "medium" : "high";
const deathLevel = (chance: number): RiskLevel =>
  chance <= 0
    ? "none"
    : chance < 0.15
      ? "low"
      : chance < 0.4
        ? "medium"
        : "high";

export function assessMission(
  members: Adventurer[],
  request: GuildRequest,
  equipment: GuildEquipment[] = [],
  stance: MissionStance = "safe",
  encounterMonster?: MonsterDefinition,
): MissionAssessment {
  const available = members.filter(
    (member) => member.status !== "dead" && member.health > 0,
  );
  const profiles = available.map((member) => ({
    member,
    ...memberBattleProfile(member, equipment),
  }));
  const recs = recommendations(request, encounterMonster);
  const monster =
    encounterMonster ??
    (request.encounter && monsterById(request.encounter.monsterId));
  const healers = profiles.filter((entry) => entry.capabilities.healing > 0);
  if (!monster) {
    const roleSupport = profiles.reduce(
      (sum, entry) =>
        sum +
        (entry.capabilities.healing > 0 ? 5 : 0) +
        (request.epidemicAction === "purify" &&
        entry.capabilities.magicRange > 0
          ? 5
          : 0),
      0,
    );
    const medical =
      !!request.epidemicAction || request.forestAction === "suppress";
    const burden =
      request.forestAction === "suppress"
        ? { low: 8, medium: 18, high: 30 }[request.eventPriority ?? "low"] *
          { safe: 0.75, balanced: 1, determined: 1.25 }[stance]
        : medical
          ? { low: 8, medium: 18, high: 35 }[request.eventPriority ?? "low"]
          : 0;
    const risks = profiles.map((entry) => ({
      memberId: entry.member.id,
      canReach: true,
      healthLoss: Math.max(
        0,
        Math.round(burden - entry.stats.resistance * 0.22 - healers.length * 5),
      ),
      deathChance: 0,
      critical: false,
    }));
    const success =
      available.length >= request.partySize &&
      teamReadiness(available, request, equipment) + roleSupport >=
        request.recommended;
    return {
      version: 1,
      stance,
      canComplete: available.length >= request.partySize,
      likelySuccess: success,
      retreated: !success,
      reason: success
        ? "The team has the skills needed for this assignment."
        : "The team lacks sufficient ability or members.",
      risks,
      injuryRisk: injuryLevel(
        Math.max(0, ...risks.map((risk) => risk.healthLoss)),
      ),
      deathRisk: "none",
      recommendations: recs,
      reachCount: profiles.length,
      healerCount: healers.length,
    };
  }
  const enemy = encounterSkillProfile(
    monster,
    request.encounter!.count,
    available,
  );
  // Encounter debuffs modify fresh profiles once; neither members nor catalog data mutate.
  for (const entry of profiles)
    for (const [key, percent] of Object.entries(enemy.partyModifiers)) {
      const stat = key as "attack" | "magic" | "speed";
      entry.stats[stat] = Math.max(
        0,
        Math.round(entry.stats[stat] * (1 + Math.max(-90, percent) / 100)),
      );
    }
  const distance = monster.combat.distance;
  const grounded = profiles.some(
    (entry) =>
      entry.capabilities.groundingRange >= distance &&
      entry.capabilities.groundingRange > 0,
  );
  const contactDistance = grounded ? 0 : distance;
  const reach = profiles.map((entry) => ({
    physical:
      entry.capabilities.physicalRange >= contactDistance ||
      (monster.combat.movement === "ground" &&
        entry.stats.speed > enemy.stats.speed * 1.2),
    magical:
      entry.capabilities.magicRange > 0 &&
      entry.capabilities.magicRange >= contactDistance,
  }));
  const reachCount = reach.filter(
    (entry) => entry.physical || entry.magical,
  ).length;
  const maxHp = profiles.map((entry) => entry.stats.hp);
  const startHp = profiles.map(
    (entry, i) => (maxHp[i] * entry.member.health) / 100,
  );
  const hp = [...startHp];
  const critical = profiles.map(() => false);
  const count = request.encounter!.count;
  const totalEnemyHp = enemy.stats.hp * count;
  let enemyHp = totalEnemyHp;
  const rounds = { safe: 8, balanced: 12, determined: 18 }[stance];
  let retreated = false;
  for (let round = 0; round < rounds && enemyHp > 0; round++) {
    const alive = profiles.map((_, i) => i).filter((i) => hp[i] > 0);
    if (!alive.length) {
      retreated = true;
      break;
    }
    let damage = 0;
    for (const i of alive) {
      const entry = profiles[i];
      const physical = reach[i].physical
        ? Math.max(0, entry.stats.attack - enemy.stats.defense * 0.65)
        : 0;
      const magical = reach[i].magical
        ? Math.max(0, entry.stats.magic - enemy.stats.resistance * 0.65) *
          (entry.member.job === "Priest" ? 0.45 : 1)
        : 0;
      const area =
        entry.member.job === "Mage" &&
        reach[i].magical &&
        monster.grouping === "Pack"
          ? Math.min(1.8, Math.sqrt(count))
          : 1;
      damage += Math.max(physical, magical * area);
    }
    enemyHp = Math.max(0, enemyHp - damage);
    if (enemyHp === 0) break;
    const enemiesAlive = Math.max(1, (count * enemyHp) / totalEnemyHp);
    const tank = alive
      .filter((i) => profiles[i].member.job === "Warrior")
      .reduce((best, i) => Math.max(best, profiles[i].stats.defense), 0);
    for (const i of alive) {
      const entry = profiles[i];
      const cover =
        entry.member.job !== "Warrior" ? Math.min(0.35, tank / 500) : 0;
      const dodge = Math.max(
        0.35,
        Math.min(1.2, (enemy.stats.speed + 30) / (entry.stats.speed + 40)),
      );
      const incoming =
        (((Math.max(0, enemy.stats.attack - entry.stats.defense * 0.65) +
          Math.max(0, enemy.stats.magic - entry.stats.resistance * 0.65) +
          enemy.pressure * 2) *
          enemiesAlive) /
          alive.length) *
        dodge *
        (1 - cover);
      hp[i] = Math.max(
        0,
        hp[i] - incoming - (maxHp[i] * enemy.poisonPercent) / 100,
      );
      if (hp[i] <= maxHp[i] * 0.15) critical[i] = true;
    }
    const heal = alive
      .filter((i) => hp[i] > 0 && profiles[i].capabilities.healing > 0)
      .reduce(
        (sum, i) =>
          sum +
          profiles[i].stats.magic * 0.18 * profiles[i].capabilities.healing,
        0,
      );
    if (heal > 0) {
      const wounded = alive
        .filter((i) => hp[i] < startHp[i])
        .sort((a, b) => hp[a] / maxHp[a] - hp[b] / maxHp[b]);
      let remaining = heal;
      for (const i of wounded) {
        const amount = Math.min(remaining, startHp[i] - hp[i]);
        hp[i] += amount;
        remaining -= amount;
        if (remaining <= 0) break;
      }
    }
    const threshold = { safe: 0.55, balanced: 0.28, determined: 0.08 }[stance];
    if (
      !reachCount ||
      damage === 0 ||
      alive.some((i) => hp[i] <= maxHp[i] * threshold)
    ) {
      retreated = true;
      break;
    }
  }
  const livingHealer = profiles.some(
    (entry, i) => entry.capabilities.healing > 0 && hp[i] > 0,
  );
  const risks = profiles.map((entry, i) => {
    const loss = Math.min(
      entry.member.health,
      Math.max(0, Math.ceil(((startHp[i] - hp[i]) / maxHp[i]) * 100 - 1e-9)),
    );
    const lethal = hp[i] <= maxHp[i] * 0.15;
    const deathChance = lethal
      ? Math.min(
          0.85,
          ({ safe: 0.12, balanced: 0.32, determined: 0.6 }[stance] +
            (hp[i] === 0 ? 0.2 : 0)) *
            (livingHealer ? 0.2 : 1),
        )
      : 0;
    return {
      memberId: entry.member.id,
      canReach: reach[i].physical || reach[i].magical,
      healthLoss: loss,
      deathChance,
      critical: critical[i] || lethal,
    };
  });
  const canComplete = reachCount > 0 && profiles.length >= request.partySize;
  const success = canComplete && enemyHp === 0;
  const reason = !reachCount
    ? "No member can reach the target. Extermination cannot be completed."
    : success
      ? "The team can reach and confront the target."
      : retreated
        ? "The team is expected to withdraw before completing the objective."
        : "The team lacks the damage needed to finish the battle.";
  return {
    version: 1,
    stance,
    canComplete,
    likelySuccess: success,
    retreated: retreated || !success,
    reason,
    risks,
    injuryRisk: injuryLevel(
      Math.max(0, ...risks.map((risk) => risk.healthLoss)),
    ),
    deathRisk: deathLevel(
      Math.max(0, ...risks.map((risk) => risk.deathChance)),
    ),
    recommendations: recs,
    reachCount,
    healerCount: healers.length,
  };
}

export function missionPlan(assessment: MissionAssessment): MissionPlan {
  const {
    version,
    stance,
    canComplete,
    likelySuccess,
    retreated,
    reason,
    risks,
  } = assessment;
  return {
    version,
    stance,
    canComplete,
    likelySuccess,
    retreated,
    reason,
    risks,
  };
}

export function recommendTeam(
  members: Adventurer[],
  request: GuildRequest,
  equipment: GuildEquipment[] = [],
  stance: MissionStance = "safe",
) {
  const available = members.filter(canDeploy);
  let best: string[] = [];
  let bestScore = -Infinity;
  const evaluate = (team: Adventurer[]) => {
    if (!teamCertified(team, request)) return;
    const result = assessMission(team, request, equipment, stance);
    const score =
      (result.canComplete ? 1000 : 0) +
      (result.likelySuccess ? 1000 : 0) -
      result.risks.reduce(
        (sum, risk) => sum + risk.deathChance * 1000 + risk.healthLoss,
        0,
      ) -
      team.length * 0.75;
    if (score > bestScore) {
      bestScore = score;
      best = team.map((member) => member.id);
    }
  };
  const visit = (start: number, team: Adventurer[]) => {
    if (team.length >= request.partySize) evaluate(team);
    if (team.length === 4) return;
    for (let i = start; i < available.length; i++)
      visit(i + 1, [...team, available[i]]);
  };
  visit(0, []);
  return best;
}
