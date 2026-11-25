import type { AdventurerJob, Attribute, BattleStats } from "./guild";

export type MissionStance = "safe" | "balanced" | "determined";
export type TacticalPreset = "offensive" | "balanced" | "defensive";
export interface MissionOptions {
  tactics: TacticalPreset;
  activeSkills?: Record<string, string[]>;
}
/** Server-authored encounter conditions; never accepted as player options. */
export interface CombatEnvironment {
  magicMultiplier?: number;
  healingMultiplier?: number;
}
export interface MissionSkillUse {
  memberId: string;
  active: string[];
  passive: string[];
  attackId?: string;
  supportId?: string;
  attackShare: number;
  supportShare: number;
}
export type RiskLevel = "none" | "low" | "medium" | "high";
export interface CombatCapabilities {
  physicalRange: number;
  magicRange: number;
  groundingRange: number;
  healing: number;
}
export interface EquipmentCombat {
  stats?: Partial<BattleStats>;
  attributes?: Partial<Record<Attribute, number>>;
  capabilities?: Partial<CombatCapabilities>;
}
export interface MemberMissionRisk {
  memberId: string;
  canReach: boolean;
  healthLoss: number;
  deathChance: number;
  critical: boolean;
}
// Stored on departure. Reopening a drawer never rerolls an expedition.
export interface MissionPlan {
  version: 1 | 2;
  tactics?: TacticalPreset;
  skillUses?: MissionSkillUse[];
  workDays?: number;
  stance: MissionStance;
  canComplete: boolean;
  likelySuccess: boolean;
  retreated: boolean;
  reason: string;
  risks: MemberMissionRisk[];
}
export interface MissionRecommendation {
  job: AdventurerJob;
  rank?: number;
  reason: string;
}
export interface MissionAssessment extends MissionPlan {
  combat?: {
    power: number;
    enemyHp: number;
    pressure: number;
    poisonPercent: number;
    notes: { skillId: string; text: string; countered: boolean }[];
    enemySkills: string[];
  };
  injuryRisk: RiskLevel;
  deathRisk: RiskLevel;
  recommendations: MissionRecommendation[];
  reachCount: number;
  healerCount: number;
}
