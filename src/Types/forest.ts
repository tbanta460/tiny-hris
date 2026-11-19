import type { AttackRegion, AttackTier } from "./monsterAttack";

export type ForestZoneId =
  | "mistwood"
  | "west-road-forest"
  | "riverside-forest"
  | "emberfall-forest";
export interface ForestZoneDefinition {
  id: ForestZoneId;
  name: string;
  locationId: string;
  regionId: AttackRegion;
  position: [number, number];
  waterAccess: "near" | "moderate" | "far";
  description: string;
  residents: {
    monsterId: string;
    population: number;
    flightWeight: number;
    response: string;
  }[];
  targetSite: string;
  migrationDays: number;
  impacts: { food: number; health: number; access: number; livelihood: number };
}
export interface ForestFire {
  id: string;
  zoneId: ForestZoneId;
  initialTier: AttackTier;
  intensity: number;
  pressure: number;
  startDay: number;
  graceUntil: number;
  status: "burning" | "contained" | "recovering" | "resolved";
  forced: boolean;
  adminStopped?: boolean;
  handledDay?: number;
  extinguishedDay?: number;
  resolvedDay?: number;
  migrationId?: string;
}
export interface ForestMigration {
  id: string;
  fireId: string;
  zoneId: ForestZoneId;
  monsterId: string;
  count: number;
  regionId: AttackRegion;
  siteId: string;
  departureDay: number;
  arrivalDay: number;
  status: "moving" | "attacking" | "resolved";
  attackId?: string;
  resolvedDay?: number;
}
export interface ForestSchedule {
  id: string;
  zoneId: ForestZoneId;
  seasonKey: string;
  tier: AttackTier;
  plannedDay: number;
  windowEnd: number;
  status: "scheduled" | "active" | "done" | "skipped";
  fireId?: string;
  reason?: string;
}
export interface ForestSystem {
  version: 1;
  seed: number;
  serial: number;
  lastDay: number;
  dryDays: number;
  weather: "rain" | "dry";
  zones: Record<
    ForestZoneId,
    { dryness: number; damage: number; population: Record<string, number> }
  >;
  fires: ForestFire[];
  migrations: ForestMigration[];
  generatedSeasons: string[];
  schedule: ForestSchedule[];
}
