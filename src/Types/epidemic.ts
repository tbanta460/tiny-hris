import type { AttackRegion, AttackTier } from "./monsterAttack";

export type EpidemicAction =
  | "cleanup"
  | "investigate"
  | "purify"
  | "water"
  | "care";
export interface EpidemicSource {
  id: string;
  kind: "environment" | "remains";
  siteId: string;
  remainsId?: string;
  contained: boolean;
}
export interface Epidemic {
  id: string;
  regionId: AttackRegion;
  transmission: "water";
  tier: AttackTier;
  startDay: number;
  status: "active" | "recovering" | "resolved";
  identified: boolean;
  contamination: number;
  illness: number;
  waterUntil: number;
  careUntil: number;
  sources: EpidemicSource[];
  resolvedDay?: number;
}
export interface ScheduledEpidemic {
  id: string;
  seasonKey: string;
  effectGroup: "illness";
  regionId: AttackRegion;
  tier: AttackTier;
  plannedDay: number;
  windowStart: number;
  windowEnd: number;
  status: "scheduled" | "active" | "done" | "skipped";
  epidemicId?: string;
  reason?: string;
}
export interface EpidemicSystem {
  version: 1;
  seed: number;
  serial: number;
  lastDay: number;
  generatedSeasons: string[];
  schedule: ScheduledEpidemic[];
  outbreaks: Epidemic[];
}
