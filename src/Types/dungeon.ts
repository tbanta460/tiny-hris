import type { GuildEquipment } from "./guild";
import type { MissionOptions, MissionStance } from "./mission";
export type DungeonGoal = "loot" | "training" | "boss";
export interface DungeonPlan {
  goal: DungeonGoal;
  days: number;
}

export interface DungeonRun {
  balanceVersion?: 1 | 2 | 3;
  goal?: DungeonGoal;
  plannedDays?: number;
  explorationDays?: number;
  pendingLevelXp?: number;
  pendingRankXp?: number;
  id: string;
  floor: number;
  memberIds: string[];
  stance: MissionStance;
  options?: MissionOptions;
  phaseWorkDays?: { inhabitants: number; boss: number };
  departedDay: number;
  nextActionDay: number;
  returnDay: number;
  returnTravelDays: number;
  phase: "inhabitants" | "boss" | "returning" | "completed";
  outcome?: "cleared" | "explored" | "retreated" | "fallen";
  pendingDrops: GuildEquipment[];
  coins: number;
  encountersWon: number;
  firstClear?: boolean;
  settledDay?: number;
  log: { day: number; text: string }[];
}

export interface DungeonState {
  version: 1;
  serial: number;
  /** Defeated bosses; unlocked floors are derived, never accepted from clients. */
  clearedFloors: Record<string, number>;
  runs: DungeonRun[];
}
