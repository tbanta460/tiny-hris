import type { AdventurerJob, BattleStats } from "./guild";
import type { MonsterFamily } from "./monster";
export type SkillKind = "active" | "passive";
export type SkillFocus = "offense" | "protection" | "support";
export type CounterTag = "guard" | "scout" | "disrupt" | "ward" | "cleanse";
export interface SkillLoadout {
  active: string[];
  passive: string[];
}
export interface SkillEffects {
  attack?: { type: "physical" | "magic"; base: number; scale: number };
  stats?: Partial<BattleStats>;
  task?: Partial<
    Record<"scouting" | "healing" | "purification" | "escort" | "labor", number>
  >;
  armorPenetration?: number;
  magicPenetration?: number;
  areaDamage?: number;
  damageReduction?: number;
  poisonReduction?: number;
  partyPoisonReduction?: number;
  debuffReduction?: number;
  healingFlat?: number;
  healingScale?: number;
  purificationTier?: number;
  careTier?: number;
  familyDamage?: Partial<Record<MonsterFamily, number>>;
  elementalWard?: {
    element: "Fire" | "Water" | "Earth" | "Wind" | "Dark" | "Arcane";
    percent: number;
  };
  counters?: Partial<Record<CounterTag, number>>;
}
export interface MemberSkill {
  id: string;
  name: string;
  job: AdventurerJob;
  kind: SkillKind;
  tier: 1 | 2 | 3;
  focus: SkillFocus;
  effects: SkillEffects;
}
export interface SkillStudy {
  institutionId: string;
  focus: SkillFocus;
  pool: string[];
  seed: number;
  startedDay: number;
  endDay: number;
  cost: number;
}
