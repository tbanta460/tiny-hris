import type { Adventurer, BattleStats } from "@/Types/guild";
export type TaskSpecialty =
  | "scouting"
  | "healing"
  | "purification"
  | "escort"
  | "labor";
export const memberTechniques: Record<
  string,
  {
    description: string;
    stats?: Partial<BattleStats>;
    task?: Partial<Record<TaskSpecialty, number>>;
  }
> = {
  "Precision Shot": { description: "Attack +3.", stats: { attack: 3 } },
  "Forest Tracking": {
    description: "Gathering and exploration readiness +3.",
    task: { scouting: 3 },
  },
  "Eagle Eye": {
    description: "Attack +2; observation readiness +2.",
    stats: { attack: 2 },
    task: { scouting: 2 },
  },
  "Shield Wall": { description: "Defense +4.", stats: { defense: 4 } },
  "Iron Resolve": { description: "Resistance +3.", stats: { resistance: 3 } },
  "Heavy Strike": { description: "Attack +3.", stats: { attack: 3 } },
  "Arcane Bolt": { description: "Magic +3.", stats: { magic: 3 } },
  "Mana Sense": {
    description: "Investigation and purification readiness +3.",
    task: { scouting: 3, purification: 3 },
  },
  "Healing Light": {
    description: "Magic +3; treatment readiness +3.",
    stats: { magic: 3 },
    task: { healing: 3 },
  },
  Purify: {
    description: "Resistance +3; purification readiness +4.",
    stats: { resistance: 3 },
    task: { purification: 4 },
  },
  Sanctuary: {
    description: "Defense +2 and Resistance +2.",
    stats: { defense: 2, resistance: 2 },
  },
  "Sword Guard": { description: "Defense +3.", stats: { defense: 3 } },
  Charge: { description: "Speed +3.", stats: { speed: 3 } },
  "Verdant Grasp": { description: "Magic +3.", stats: { magic: 3 } },
  "Herbal Lore": {
    description: "Gathering and treatment readiness +3.",
    task: { scouting: 3, healing: 3 },
  },
  "Nature Ward": { description: "Resistance +3.", stats: { resistance: 3 } },
  "Quick Shot": {
    description: "Attack +2 and Speed +1.",
    stats: { attack: 2, speed: 1 },
  },
  "Rune Reading": {
    description: "Investigation and purification readiness +3.",
    task: { scouting: 3, purification: 3 },
  },
};
export function techniqueStats(member: Adventurer) {
  const stats: Partial<BattleStats> = {};
  for (const name of new Set(member.skills))
    for (const [key, value] of Object.entries(
      memberTechniques[name]?.stats ?? {},
    ))
      stats[key as keyof BattleStats] =
        (stats[key as keyof BattleStats] ?? 0) + value;
  return stats;
}
export const techniqueTaskBonus = (member: Adventurer, task: TaskSpecialty) =>
  [...new Set(member.skills)].reduce(
    (sum, name) => sum + (memberTechniques[name]?.task?.[task] ?? 0),
    0,
  );
