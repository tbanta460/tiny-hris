import { calendarAt } from "./calendar";
import {
  attackProfiles,
  guildLevel,
  seededRandom,
  seedFromString,
} from "./monsterAttack";
import type { AttackRegion, AttackTier } from "@/Types/monsterAttack";
import type { Epidemic, EpidemicSystem } from "@/Types/epidemic";

// These sites share a water intake, irrigation channel, or nearby runoff.
// Corpses elsewhere still require cleanup, but do not contaminate every river.
export const waterSites: Record<AttackRegion, string[]> = {
  aurelia: ["west-gate", "food-storehouse"],
  alderfall: ["west-fields", "well"],
  willowmere: ["fish-market", "water-intake", "riverside"],
};
export const waterIntake: Record<AttackRegion, string> = {
  aurelia: "food-storehouse",
  alderfall: "well",
  willowmere: "water-intake",
};
export const epidemicTier = (illness: number): AttackTier =>
  illness >= 45 ? "high" : illness >= 20 ? "medium" : "low";
export const epidemicLabel = (outbreak: Epidemic) =>
  outbreak.status === "resolved"
    ? "Pulih"
    : outbreak.status === "recovering"
      ? "Dalam pemulihan"
      : "Wabah berlangsung";

export function generateEpidemicSchedule(
  system: EpidemicSystem,
  day: number,
  xp: number,
  notBefore = day,
) {
  const date = calendarAt(day);
  const key = `${date.year}-${date.seasonIndex}`;
  if (system.generatedSeasons.includes(key)) return;
  system.generatedSeasons.push(key);
  const rng = seededRandom(system.seed ^ seedFromString(`epidemic-${key}`));
  const level = guildLevel(xp);
  const budget = level >= 5 ? 2 : 1;
  const start = day - date.dayOfSeason + 1;
  const candidates = attackProfiles
    .flatMap((profile) =>
      [0, 1, 2].map((window) => ({ region: profile.id, window, order: rng() })),
    )
    .sort((a, b) => a.order - b.order);
  let made = 0;
  if (rng() < 0.25) return;
  for (const entry of candidates) {
    if (made >= budget) break;
    if (rng() > 0.45) continue;
    const windowStart = start + entry.window * 10;
    const windowEnd = windowStart + 9;
    const previous = [
      ...system.schedule
        .filter(
          (item) => item.regionId === entry.region && item.status !== "skipped",
        )
        .map((item) => item.plannedDay),
      ...system.outbreaks
        .filter((item) => item.regionId === entry.region)
        .map((item) => item.startDay),
    ];
    const available = Array.from(
      { length: 10 },
      (_, i) => windowStart + i,
    ).filter(
      (candidate) =>
        candidate >= notBefore &&
        previous.every((other) => Math.abs(candidate - other) >= 10),
    );
    if (!available.length) continue;
    const tier: AttackTier =
      level >= 5 && rng() > 0.75
        ? "high"
        : level >= 2 && rng() > 0.5
          ? "medium"
          : "low";
    system.schedule.push({
      id: `epidemic-schedule-${key}-${entry.region}-${entry.window}`,
      seasonKey: key,
      effectGroup: "illness",
      regionId: entry.region,
      tier,
      plannedDay: available[Math.floor(rng() * available.length)],
      windowStart,
      windowEnd,
      status: "scheduled",
    });
    made++;
  }
  system.schedule.sort((a, b) => a.plannedDay - b.plannedDay);
}
