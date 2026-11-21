import type {
  Adventurer,
  AdventurerJob,
  Attribute,
  BattleStats,
} from "@/Types/guild";

export const MEMBER_LEVEL_CAP = 30;
export const BASE_ATTRIBUTE_CAP = 20;
export const EFFECTIVE_ATTRIBUTE_CAP = 25;
export const MEMBER_STAT_CAPS: BattleStats = {
  hp: 350,
  attack: 80,
  defense: 65,
  magic: 80,
  resistance: 65,
  speed: 75,
};
/** Legacy raw progress is retained; all deployed profiles obey the same ceilings. */
export const trainingAttributeCap = (member: Adventurer) =>
  member.statScale === 2 ? BASE_ATTRIBUTE_CAP : 100;
export const effectiveAttributeCap = (member: Adventurer) =>
  member.statScale === 2 ? EFFECTIVE_ATTRIBUTE_CAP : 100;
export function limitBattleStats(stats: BattleStats): BattleStats {
  return Object.fromEntries(
    Object.entries(stats).map(([key, value]) => [
      key,
      Math.max(
        key === "hp" ? 1 : 0,
        Math.min(MEMBER_STAT_CAPS[key as keyof BattleStats], value),
      ),
    ]),
  ) as unknown as BattleStats;
}

export type MemberQuality = "ordinary" | "promising" | "excellent";
export const qualityLabels: Record<MemberQuality, string> = {
  ordinary: "Ordinary",
  promising: "Promising",
  excellent: "Excellent",
};
export const STARTING_GUILD_SILVER = 900;
export const STARTING_MEMBER_SILVER = 30;
export const attributeKeys: Attribute[] = [
  "strength",
  "agility",
  "vitality",
  "intelligence",
  "willpower",
  "perception",
];
export const jobAttributes: Record<AdventurerJob, [Attribute, Attribute]> = {
  Warrior: ["strength", "vitality"],
  Archer: ["agility", "perception"],
  Mage: ["intelligence", "willpower"],
  Priest: ["willpower", "intelligence"],
};

/** New growth scale is explicit so old characters keep their existing formulas. */
export const usesStarterScale = (member: Adventurer) => member.statScale === 2;

export function starterBattleStats(member: Adventurer): BattleStats {
  const a = Object.fromEntries(
    attributeKeys.map((key) => [
      key,
      Math.max(1, Math.min(EFFECTIVE_ATTRIBUTE_CAP, member.attributes[key])),
    ]),
  ) as Record<Attribute, number>;
  const level = Math.max(0, Math.min(MEMBER_LEVEL_CAP, member.level) - 1);
  const warrior = member.job === "Warrior";
  const caster = member.job === "Mage" || member.job === "Priest";
  return {
    hp: Math.round(100 + (a.vitality - 1) * 5 + (warrior ? 10 : 0) + level * 3),
    attack: Math.round(
      3 +
        (member.job === "Archer"
          ? a.agility * 1.5 + a.perception * 0.5
          : a.strength * 2) +
        (warrior ? 2 : 0) +
        level * 0.5,
    ),
    defense: Math.round(
      1 + a.vitality + a.strength * 0.25 + (warrior ? 2 : 0) + level * 0.3,
    ),
    magic: Math.round(
      (caster ? 3 : 0) +
        (a.intelligence * 1.5 + a.willpower * 0.5) * (caster ? 1 : 0.35) +
        level * 0.5,
    ),
    resistance: Math.round(
      1 + a.willpower + a.intelligence * 0.25 + level * 0.3,
    ),
    speed: Math.round(2 + a.agility * 1.5 + a.perception * 0.5 + level * 0.3),
  };
}

export function initialAttributes(
  job: AdventurerJob,
  quality: MemberQuality,
  random: () => number,
): Record<Attribute, number> {
  const result = Object.fromEntries(
    attributeKeys.map((key) => [key, 1]),
  ) as Record<Attribute, number>;
  const [primary, secondary] = jobAttributes[job];
  const tier = quality === "excellent" ? 2 : quality === "promising" ? 1 : 0;
  result[primary] = 2 + tier;
  result[secondary] = tier === 2 ? 3 : 2;
  const support = attributeKeys.filter(
    (key) => key !== primary && key !== secondary,
  );
  result[support[Math.floor(random() * support.length)]] = 2;
  if (tier > 0) {
    const remaining = support.filter((key) => result[key] === 1);
    result[remaining[Math.floor(random() * remaining.length)]] = 2;
  }
  return result;
}
