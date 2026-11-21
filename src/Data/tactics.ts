import type { Adventurer, BattleStats, GuildRequest } from "@/Types/guild";
import type { MissionOptions, TacticalPreset } from "@/Types/mission";
import type { MemberSkill } from "@/Types/skills";
import type { MonsterDefinition } from "@/Types/monster";
import { equippedSkills, learnedSkills, skillLoadout } from "./memberSkills";
import { canEquipSkillLoadout } from "./skillTraining";

export const tacticalLabels: Record<TacticalPreset, string> = {
  offensive: "Offensive",
  balanced: "Balanced",
  defensive: "Defensive",
};
export const tacticalDescriptions: Record<TacticalPreset, string> = {
  offensive: "Prioritize attack power; support is limited.",
  balanced: "Share effort between attacks and support.",
  defensive:
    "Prioritize protection and recovery; difficult work may take longer.",
};
export const isTactics = (value: unknown): value is TacticalPreset =>
  value === "offensive" || value === "balanced" || value === "defensive";
export function assignmentOptions(
  members: Adventurer[],
  draft: MissionOptions,
): MissionOptions {
  return {
    tactics: draft.tactics,
    activeSkills: Object.fromEntries(
      members.map((member) => [
        member.id,
        draft.activeSkills?.[member.id] ??
          (draft.activeSkills
            ? choosePresetSkills(member, draft.tactics)
            : skillLoadout(member).active),
      ]),
    ),
  };
}
export function validMissionOptions(value: unknown): value is MissionOptions {
  if (!value || typeof value !== "object") return false;
  const options = value as MissionOptions;
  return (
    Object.keys(options).every(
      (key) => key === "tactics" || key === "activeSkills",
    ) &&
    isTactics(options.tactics) &&
    (options.activeSkills === undefined ||
      (!!options.activeSkills &&
        typeof options.activeSkills === "object" &&
        !Array.isArray(options.activeSkills) &&
        Object.keys(options.activeSkills).length <= 4 &&
        Object.entries(options.activeSkills).every(
          ([id, skills]) =>
            id.length > 0 &&
            id.length <= 100 &&
            Array.isArray(skills) &&
            skills.length <= 2 &&
            skills.every((s) => typeof s === "string" && s.length <= 100) &&
            new Set(skills).size === skills.length,
        )))
  );
}
export function missionLoadoutError(
  members: Adventurer[],
  options?: MissionOptions,
): string | null {
  if (!options) return null;
  if (!validMissionOptions(options))
    return "Invalid tactics or skill selection.";
  for (const [id, active] of Object.entries(options.activeSkills ?? {})) {
    const member = members.find((m) => m.id === id);
    if (
      !member ||
      !canEquipSkillLoadout(member, {
        active,
        passive: skillLoadout(member).passive,
      })
    )
      return "Choose up to 2 learned active skills for each selected member.";
  }
  return null;
}
export const missionMembers = (
  members: Adventurer[],
  options?: MissionOptions,
) =>
  members.map((member) => ({
    ...member,
    equippedSkills: {
      ...skillLoadout(member),
      ...(options?.activeSkills?.[member.id] !== undefined
        ? { active: options.activeSkills[member.id] }
        : {}),
    },
  }));
export function skillCategory(skill: MemberSkill) {
  if (skill.kind === "passive") return "Passive";
  const e = skill.effects;
  return e.attack
    ? "Attack"
    : e.healingScale
      ? "Healing"
      : e.purificationTier
        ? "Purification"
        : e.partyPoisonReduction
          ? "Cleanse"
          : e.damageReduction || e.counters
            ? "Protection"
            : "Buff";
}
export function choosePresetSkills(
  member: Adventurer,
  tactics: TacticalPreset,
) {
  const learned = learnedSkills(member).filter((s) => s.kind === "active");
  const score = (s: MemberSkill) => {
    const e = s.effects;
    const attack = e.attack
      ? 10 +
        s.tier +
        (e.armorPenetration ?? e.magicPenetration ?? 0) / 10 +
        (e.areaDamage ?? 0) / 20
      : 0;
    const support = e.healingScale
      ? 10 + s.tier
      : e.purificationTier
        ? 5 + s.tier
        : e.partyPoisonReduction
          ? 8
          : (e.damageReduction ?? 0) / 3 +
            Object.keys(e.counters ?? {}).length * 4 +
            Object.values(e.stats ?? {}).reduce((a, b) => a + b, 0);
    return tactics === "offensive"
      ? attack * 3 + support
      : tactics === "defensive"
        ? support * 3 + attack
        : Math.max(attack, support);
  };
  const sorted = [...learned].sort(
    (a, b) => score(b) - score(a) || a.id.localeCompare(b.id),
  );
  if (tactics === "balanced") {
    const attack = sorted.find((s) => s.effects.attack),
      support = sorted.find((s) => !s.effects.attack);
    return [
      ...new Set(
        [attack?.id, support?.id, ...sorted.map((s) => s.id)].filter(
          (id): id is string => !!id,
        ),
      ),
    ].slice(0, 2);
  }
  return sorted.slice(0, 2).map((s) => s.id);
}
export function attackPower(
  stats: BattleStats,
  skill: MemberSkill | undefined,
  monster: MonsterDefinition,
  count: number,
  reach: { physical: boolean; magical: boolean },
) {
  const e = skill?.effects;
  const physical = reach.physical
    ? Math.max(
        0,
        (e?.attack?.type === "physical"
          ? e.attack.base + stats.attack * e.attack.scale
          : stats.attack) -
          monster.stats.defense * (1 - (e?.armorPenetration ?? 0) / 100) * 0.65,
      )
    : 0;
  const magical = reach.magical
    ? Math.max(
        0,
        (e?.attack?.type === "magic"
          ? e.attack.base + stats.magic * e.attack.scale
          : stats.magic) -
          monster.stats.resistance *
            (1 - (e?.magicPenetration ?? 0) / 100) *
            0.65,
      )
    : 0;
  const base =
    e?.attack?.type === "physical"
      ? physical
      : e?.attack?.type === "magic"
        ? magical
        : Math.max(physical, magical);
  return base * (1 + (count >= 2 ? (e?.areaDamage ?? 0) : 0) / 100);
}
export function selectMemberSkills(
  member: Adventurer,
  stats: BattleStats,
  monster: MonsterDefinition | undefined,
  count: number,
  request: GuildRequest,
  tactics: TacticalPreset,
  reach: { physical: boolean; magical: boolean } = {
    physical: true,
    magical: true,
  },
) {
  const skills = equippedSkills(member),
    active = skills.filter((s) => s.kind === "active");
  const attack = monster
    ? [...active]
        .filter((s) => s.effects.attack)
        .sort(
          (a, b) =>
            attackPower(stats, b, monster, count, reach) -
              attackPower(stats, a, monster, count, reach) ||
            a.id.localeCompare(b.id),
        )[0]
    : undefined;
  const hasPoison = monster?.skills.some((s) =>
    s.effects.some((e) => e.kind === "poison"),
  );
  const hasDebuff = monster?.skills.some((s) =>
    s.effects.some((e) => e.kind === "party-stat-percent"),
  );
  const supportScore = (s: MemberSkill) => {
    const e = s.effects;
    if (request.epidemicAction === "purify" && e.purificationTier)
      return 100 + e.purificationTier;
    if (request.epidemicAction === "care" && e.careTier)
      return 100 + e.careTier;
    return (
      (hasPoison ? (e.partyPoisonReduction ?? 0) : 0) +
      (hasDebuff ? (e.counters?.ward ?? 0) * 40 : 0) +
      (e.healingFlat ?? 0) +
      (e.healingScale ?? 0) * stats.magic +
      (e.damageReduction ?? 0) +
      Object.values(e.stats ?? {}).reduce((a, b) => a + b, 0) +
      Object.values(e.counters ?? {}).reduce((a, b) => a + b, 0) * 2
    );
  };
  const support = active
    .filter((s) => !s.effects.attack)
    .sort(
      (a, b) => supportScore(b) - supportScore(a) || a.id.localeCompare(b.id),
    )[0];
  const hasSupport = !!support || member.job === "Priest";
  const supportShare = !monster
    ? 1
    : !hasSupport
      ? 0
      : !attack
        ? { offensive: 0.35, balanced: 0.75, defensive: 1 }[tactics]
        : { offensive: 0.15, balanced: 0.35, defensive: 0.65 }[tactics];
  const selected = {
    ...member,
    equippedSkills: {
      active: [attack?.id, support?.id].filter((id): id is string => !!id),
      passive: skillLoadout(member).passive,
    },
  };
  return {
    member: selected,
    attack,
    support,
    attackShare: 1 - supportShare,
    supportShare,
  };
}
