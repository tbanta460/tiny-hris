import { calendarAt } from "./calendar";
import { guildLevel, seededRandom, seedFromString } from "./monsterAttack";
import type {
  ForestSystem,
  ForestZoneDefinition,
  ForestZoneId,
} from "@/Types/forest";
import type { GuildState } from "@/Types/guild";
import type { AttackTier } from "@/Types/monsterAttack";

export const forestZones: ForestZoneDefinition[] = [
  {
    id: "mistwood",
    name: "Hutan Mistwood",
    locationId: "mistwood",
    regionId: "alderfall",
    position: [14, 39],
    waterAccess: "far",
    description:
      "Hutan barat di dekat ladang Alderfall. Akses air pemadaman terbatas.",
    residents: [
      {
        monsterId: "thorn-wolf",
        population: 18,
        flightWeight: 1,
        response: "Cepat meninggalkan sarang dan mencari mangsa di ladang.",
      },
      {
        monsterId: "stone-boar",
        population: 8,
        flightWeight: 0.65,
        response:
          "Bertahan lebih lama, lalu menerobos keluar dari wilayah terbakar.",
      },
      {
        monsterId: "spore-moth",
        population: 14,
        flightWeight: 0.9,
        response: "Terbang keluar mencari tutupan hutan yang aman.",
      },
    ],
    targetSite: "west-fields",
    migrationDays: 3,
    impacts: { food: 12, health: 8, access: 6, livelihood: 15 },
  },
  {
    id: "west-road-forest",
    name: "Hutan Jalan Barat",
    locationId: "west-road",
    regionId: "aurelia",
    position: [35, 28],
    waterAccess: "moderate",
    description: "Tutupan hutan di sekitar jalur pengiriman pangan ke Aurelia.",
    residents: [
      {
        monsterId: "thorn-wolf",
        population: 10,
        flightWeight: 1,
        response: "Keluar ke jalan ketika sarangnya terancam.",
      },
      {
        monsterId: "goblin-scout",
        population: 12,
        flightWeight: 0.75,
        response:
          "Meninggalkan perkemahan dan memanfaatkan kekacauan untuk merampok.",
      },
    ],
    targetSite: "west-gate",
    migrationDays: 3,
    impacts: { food: 4, health: 6, access: 22, livelihood: 12 },
  },
  {
    id: "riverside-forest",
    name: "Hutan Tepian",
    locationId: "river",
    regionId: "willowmere",
    position: [68, 84],
    waterAccess: "near",
    description:
      "Hutan lembap di dekat sungai. Air lebih mudah dijangkau, tetapi tutupan yang kering tetap dapat terbakar.",
    residents: [
      {
        monsterId: "marsh-slime",
        population: 12,
        flightWeight: 0.3,
        response: "Berpindah mengikuti tepian dan sumber air.",
      },
      {
        monsterId: "spore-moth",
        population: 10,
        flightWeight: 0.9,
        response: "Mencari pepohonan yang belum terbakar di dekat desa.",
      },
    ],
    targetSite: "water-intake",
    migrationDays: 3,
    impacts: { food: 8, health: 7, access: 8, livelihood: 12 },
  },
  {
    id: "emberfall-forest",
    name: "Hutan Emberfall",
    locationId: "emberfall",
    regionId: "aurelia",
    position: [89, 59],
    waterAccess: "far",
    description:
      "Hutan luas di sekitar tambang. Kawanan yang keluar lebih dahulu mengancam pekerja dan jalur tambang sebelum mendekati Aurelia.",
    residents: [
      {
        monsterId: "stone-boar",
        population: 14,
        flightWeight: 0.65,
        response: "Menerobos keluar menuju tempat kerja yang terbuka.",
      },
      {
        monsterId: "goblin-scout",
        population: 10,
        flightWeight: 0.75,
        response: "Keluar dari perkemahan dan mengincar pengiriman bijih.",
      },
    ],
    targetSite: "east-gate",
    migrationDays: 3,
    impacts: { food: 2, health: 6, access: 12, livelihood: 20 },
  },
];
export const forestZone = (id: string) =>
  forestZones.find((zone) => zone.id === id);
export const forestTier = (intensity: number): AttackTier =>
  intensity <= 30 ? "low" : intensity <= 65 ? "medium" : "high";
export const forestTierLabel = {
  low: "Kecil",
  medium: "Sedang",
  high: "Besar",
};
export const forestWaterLabel = {
  near: "Dekat sungai",
  moderate: "Akses air sedang",
  far: "Jauh dari sungai",
};
export const forestStageLabel = {
  burning: "Api aktif",
  contained: "Api terkendali",
  recovering: "Pemulihan hutan",
  resolved: "Pulih",
};
export const forestResponse = {
  low: { size: 1, readiness: 38, cost: 25, reward: 180 },
  medium: { size: 2, readiness: 52, cost: 45, reward: 280 },
  high: { size: 3, readiness: 65, cost: 70, reward: 420 },
};

export function newForestSystem(seed: number, day: number): ForestSystem {
  const date = calendarAt(day);
  return {
    version: 1,
    seed,
    serial: 0,
    lastDay: day,
    dryDays: 0,
    weather: "dry",
    zones: Object.fromEntries(
      forestZones.map((zone) => [
        zone.id,
        {
          dryness: date.season.id === "summer" ? 45 : 20,
          damage: 0,
          population: Object.fromEntries(
            zone.residents.map((entry) => [entry.monsterId, entry.population]),
          ),
        },
      ]),
    ) as ForestSystem["zones"],
    fires: [],
    migrations: [],
    generatedSeasons: [],
    schedule: [],
  };
}

/** One stored list per season. Candidates only start when the dry-weather rules hold. */
export function generateForestSchedule(
  system: ForestSystem,
  day: number,
  guildXp = 0,
  notBefore = day,
) {
  const date = calendarAt(day);
  const key = `${date.year}-${date.seasonIndex}`;
  if (system.generatedSeasons.includes(key)) return;
  system.generatedSeasons.push(key);
  if (!["summer", "autumn"].includes(date.season.id)) return;
  const rng = seededRandom(
    system.seed ^ seedFromString(`forest-season-${key}`),
  );
  const seasonStart = day - date.dayOfSeason + 1;
  const budget = Math.min(4, 1 + Math.floor((guildLevel(guildXp) - 1) / 3));
  const candidates = forestZones
    .flatMap((zone) =>
      [0, 1, 2].map((window) => ({ zone, window, order: rng() })),
    )
    .sort((a, b) => a.order - b.order);
  let made = 0;
  for (const { zone, window } of candidates) {
    if (made >= budget) break;
    const chance =
      (zone.waterAccess === "far"
        ? 0.65
        : zone.waterAccess === "moderate"
          ? 0.4
          : 0.2) * (date.season.id === "autumn" ? 0.25 : 1);
    if (rng() > chance) continue;
    const plannedDay = seasonStart + window * 10 + Math.floor(rng() * 10);
    const windowEnd = seasonStart + window * 10 + 9;
    if (plannedDay < notBefore) continue;
    const previous = [
      ...system.schedule
        .filter(
          (entry) => entry.zoneId === zone.id && entry.status !== "skipped",
        )
        .map((entry) => entry.plannedDay),
      ...system.fires
        .filter((fire) => fire.zoneId === zone.id)
        .map((fire) => fire.startDay),
    ];
    if (previous.some((previousDay) => Math.abs(plannedDay - previousDay) < 10))
      continue;
    const maxTier =
      guildLevel(guildXp) < 3 ? 1 : guildLevel(guildXp) < 6 ? 2 : 3;
    const tier = (["low", "medium", "high"] as const)[
      Math.floor(rng() * maxTier)
    ];
    system.schedule.push({
      id: `fire-slot-${key}-${zone.id}-${window}`,
      zoneId: zone.id,
      seasonKey: key,
      tier,
      plannedDay,
      windowEnd,
      status: "scheduled",
    });
    made++;
  }
}

export function forestPenalties(
  state: Pick<GuildState, "forests">,
  regionId: string,
) {
  const result = { food: 0, health: 0, access: 0, livelihood: 0 };
  for (const zone of forestZones) {
    if (zone.regionId !== regionId) continue;
    const condition = state.forests?.zones[zone.id];
    if (!condition) continue;
    const fire = state.forests!.fires.find(
      (fire) =>
        fire.zoneId === zone.id &&
        ["burning", "contained"].includes(fire.status),
    );
    const disruption = Math.max(condition.damage, fire?.intensity ?? 0) / 100;
    result.food += zone.impacts.food * disruption;
    result.access += zone.impacts.access * disruption;
    result.livelihood += zone.impacts.livelihood * disruption;
    result.health += fire
      ? (zone.impacts.health * fire.intensity) / 100
      : condition.damage * 0.025;
  }
  return result;
}
export function isForestZoneId(id: unknown): id is ForestZoneId {
  return typeof id === "string" && !!forestZone(id);
}
