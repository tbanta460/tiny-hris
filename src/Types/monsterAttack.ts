import type { CommunityArea } from "./guild";

export type AttackTier = "low" | "medium" | "high";
export type AttackRegion = "aurelia" | "alderfall" | "willowmere";
export interface SiteCondition {
  damage: number;
  occupiedBy: string | null;
  clearedDay: number | null;
}
export interface RegionSupplies {
  stock: number;
  shortageDays: number;
  foodScore: number;
}
export interface MonsterAttack {
  migrationId?: string;
  migrantCount?: number;
  monsterId?: string;
  id: string;
  kind: "monster-assault";
  effectGroup: "destruction";
  regionId: AttackRegion;
  tier: AttackTier;
  startDay: number;
  path: string[];
  stage: number;
  nextSpreadDay: number;
  status: "active" | "resolved";
  forced: boolean;
  resolvedDay: number | null;
}
export interface ScheduledAttack {
  id: string;
  seasonKey: string;
  effectGroup: "destruction";
  regionId: AttackRegion;
  siteId: string;
  tier: AttackTier;
  plannedDay: number;
  windowStart: number;
  windowEnd: number;
  status: "scheduled" | "active" | "done" | "skipped";
  attackId: string | null;
  reason: string | null;
}
export interface GuildEventSystem {
  version: 1;
  seed: number;
  serial: number;
  schedulingEnabled: boolean;
  generatedSeasons: string[];
  schedule: ScheduledAttack[];
  attacks: MonsterAttack[];
  sites: Record<string, SiteCondition>;
  supplies: Record<AttackRegion, RegionSupplies>;
  guildXp: number;
  rewardedRequests: string[];
  rewardedEvents: string[];
}
export interface AttackRegionProfile {
  id: AttackRegion;
  path: string[];
  foodSite: string;
  storageSite: string;
  accessSite: string;
}
export const attackAreas: CommunityArea[] = [
  "safety",
  "food",
  "access",
  "livelihood",
];
