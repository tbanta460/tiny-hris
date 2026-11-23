import type { GuildEquipment } from "./guild";
import type { MissionOptions, MissionStance } from "./mission";

export interface DungeonRun {
  balanceVersion?: 1;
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
  outcome?: "cleared" | "retreated" | "fallen";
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
