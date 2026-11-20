import { calendarAt } from "./calendar";
import type {
  AttackRegion,
  AttackRegionProfile,
  AttackTier,
  GuildEventSystem,
  SiteCondition,
} from "@/Types/monsterAttack";

export const attackProfiles: AttackRegionProfile[] = [
  {
    id: "alderfall",
    path: ["west-fields", "village-square", "granary", "village-gate"],
    foodSite: "west-fields",
    storageSite: "granary",
    accessSite: "village-gate",
  },
  {
    id: "aurelia",
    path: ["west-gate", "market", "square", "food-storehouse"],
    foodSite: "market",
    storageSite: "food-storehouse",
    accessSite: "west-gate",
  },
  {
    id: "willowmere",
    path: ["watchpost", "fish-market", "willow-square", "storehouse"],
    foodSite: "fish-market",
    storageSite: "storehouse",
    accessSite: "watchpost",
  },
];
export const attackTiers: Record<
  AttackTier,
  {
    label: string;
    initialDamage: number;
    dailyDamage: number;
    count: number;
    readiness: number;
    partySize: number;
    rank: string;
    eventXp: number;
  }
> = {
  low: {
    label: "Low",
    initialDamage: 15,
    dailyDamage: 10,
    count: 2,
    readiness: 40,
    partySize: 1,
    rank: "I",
    eventXp: 50,
  },
  medium: {
    label: "Medium",
    initialDamage: 35,
    dailyDamage: 15,
    count: 3,
    readiness: 53,
    partySize: 2,
    rank: "II",
    eventXp: 80,
  },
  high: {
    label: "High",
    initialDamage: 60,
    dailyDamage: 20,
    count: 5,
    readiness: 67,
    partySize: 3,
    rank: "III",
    eventXp: 120,
  },
};
export const siteKey = (region: string, site: string) => `${region}/${site}`;
export const emptySite = (): SiteCondition => ({
  damage: 0,
  occupiedBy: null,
  clearedDay: null,
});
export const damageLabel = (damage: number) =>
  damage === 0
    ? "Intact"
    : damage <= 30
      ? "Low"
      : damage <= 60
        ? "Medium"
        : "High";
export const siteCapacity = (site?: SiteCondition) =>
  !site ? 1 : site.occupiedBy ? 0 : Math.max(0, 1 - site.damage / 100);
export const profileFor = (id: string) =>
  attackProfiles.find((profile) => profile.id === id);
export const xpForLevel = (level: number) => 50 * (level - 1) * level;
export function guildLevel(xp: number) {
  let level = 1;
  while (level < 20 && xp >= xpForLevel(level + 1)) level++;
  return level;
}
export function seedFromString(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++)
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return hash >>> 0;
}
export function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let n = Math.imul(value ^ (value >>> 15), value | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
export function newEventSystem(
  seed: number,
  populations: Record<AttackRegion, number>,
  initialDay: number,
): GuildEventSystem {
  const system: GuildEventSystem = {
    version: 1,
    seed,
    serial: 0,
    schedulingEnabled: true,
    generatedSeasons: [],
    schedule: [],
    attacks: [],
    sites: {},
    supplies: {
      aurelia: {
        stock: populations.aurelia * 13,
        shortageDays: 0,
        foodScore: 92,
      },
      alderfall: {
        stock: populations.alderfall * 13,
        shortageDays: 0,
        foodScore: 95,
      },
      willowmere: {
        stock: populations.willowmere * 13,
        shortageDays: 0,
        foodScore: 92,
      },
    },
    guildXp: 0,
    rewardedRequests: [],
    rewardedEvents: [],
  };
  generateSeasonSchedule(system, initialDay, initialDay + 1);
  return system;
}

// Generate the list once. Nothing here starts an attack or changes a site.
export function generateSeasonSchedule(
  system: GuildEventSystem,
  day: number,
  notBefore = day,
) {
  const date = calendarAt(day);
  const key = `${date.year}-${date.seasonIndex}`;
  if (system.generatedSeasons.includes(key)) return;
  system.generatedSeasons.push(key);
  const start = day - date.dayOfSeason + 1;
  const rng = seededRandom(system.seed ^ seedFromString(key));
  if (rng() < 0.15) return;
  const budget = Math.min(
    6,
    2 + Math.floor((guildLevel(system.guildXp) - 1) / 2),
  );
  const candidates = attackProfiles
    .flatMap((profile) =>
      [0, 1, 2].map((window) => ({ region: profile.id, window, order: rng() })),
    )
    .sort((a, b) => a.order - b.order);
  let made = 0;
  for (const entry of candidates) {
    if (made >= budget) break;
    // Slots are opportunities; a season can legitimately have no attacks.
    if (rng() > 0.55) continue;
    const windowStart = start + entry.window * 10;
    const windowEnd = windowStart + 9;
    const previous = [
      ...system.schedule
        .filter(
          (item) => item.regionId === entry.region && item.status !== "skipped",
        )
        .map((item) => item.plannedDay),
      ...system.attacks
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
    const plannedDay = available[Math.floor(rng() * available.length)];
    const level = guildLevel(system.guildXp);
    const roll = rng();
    const tier: AttackTier =
      level >= 5 && roll > 0.75
        ? "high"
        : level >= 2 && roll > 0.5
          ? "medium"
          : "low";
    system.schedule.push({
      id: `schedule-${key}-${entry.region}-${entry.window}`,
      seasonKey: key,
      effectGroup: "destruction",
      regionId: entry.region,
      siteId: profileFor(entry.region)!.path[0],
      tier,
      plannedDay,
      windowStart,
      windowEnd,
      status: "scheduled",
      attackId: null,
      reason: null,
    });
    made++;
  }
  system.schedule.sort((a, b) => a.plannedDay - b.plannedDay);
}
