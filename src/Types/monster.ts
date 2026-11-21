import type { AdventurerJob, BattleStats, CommunityArea } from "./guild";
import type { CounterTag } from "./skills";

export type SkillCondition = "always" | "outnumbering";
export type MonsterTier = 1 | 2 | 3 | 4 | 5;
export type MonsterFamily =
  | "Beast"
  | "Humanoid"
  | "Undead"
  | "Construct"
  | "Dragon"
  | "Ooze"
  | "Aberration";
export type MonsterDisposition =
  | "Passive"
  | "Defensive"
  | "Territorial"
  | "Aggressive";
export type MonsterCombatEffect =
  | {
      kind: "party-stat-percent";
      stat: "attack" | "magic" | "speed";
      percent: number;
      when: SkillCondition;
      counter: { job: AdventurerJob; mitigation: number; skill?: CounterTag };
    }
  | {
      kind: "poison";
      percent: number;
      when: SkillCondition;
      counter: { job: AdventurerJob; mitigation: number; skill?: CounterTag };
    }
  | {
      kind: "stat-percent";
      stat: keyof BattleStats;
      percent: number;
      when: SkillCondition;
    }
  | {
      kind: "pressure";
      points: number;
      when: SkillCondition;
      counter: { job: AdventurerJob; mitigation: number; skill?: CounterTag };
    };

export interface MonsterSkill {
  id: string;
  name: string;
  description: string;
  effects: MonsterCombatEffect[];
}

export type MonsterWorldCondition =
  | "active-threat"
  | "caravan-uses-route"
  | "productive-farmland"
  | "workers-exposed"
  | "water-used-by-residents"
  | "medicinal-plants-present"
  | "food-stored";

// Capacity modifiers describe one affected site/route, never a direct daily
// subtraction from a settlement score. A future daily simulation owns their use.
export interface MonsterWorldEffect {
  id: string;
  name: string;
  trigger: "while-active";
  target:
    | "farmland"
    | "food-store"
    | "trade-route"
    | "water-source"
    | "herb-site"
    | "worksite";
  affectedNeeds: CommunityArea[];
  conditions: MonsterWorldCondition[];
  impact:
    | {
        kind: "production-loss";
        resource: "food" | "medicine";
        percent: number;
      }
    | {
        kind: "delivery-loss";
        cargo: "all" | "food" | "medicine";
        percent: number;
      }
    | { kind: "work-disruption"; percent: number }
    | { kind: "storage-loss"; resource: "food"; percent: number }
    | { kind: "exposure"; hazard: "poison" | "disease"; severity: number };
  description: string;
}

export interface MonsterDefinition {
  id: string;
  name: string;
  prototype: true;
  role: string;
  tier: MonsterTier;
  family: MonsterFamily;
  element: "Neutral" | "Earth" | "Water" | "Wind" | "Fire" | "Dark" | "Arcane";
  grouping: "Pack" | "Solitary" | "Small group";
  habitats: string[];
  habitatDescription?: string;
  traits: string[];
  behavior: string;
  combat: { movement: "ground" | "flying"; distance: number };
  temperament: {
    disposition: MonsterDisposition;
    aggression: number;
    motivation: string;
    approach: string;
    retreatBelowHpPercent: number;
  };
  remains: "corpse" | "crystal";
  aftermath: {
    cleanup: string;
    hazard?: { kind: "disease"; delayDays: number; severity: number };
  };
  skills: MonsterSkill[];
  worldEffects: MonsterWorldEffect[];
  weakness: string;
  stats: BattleStats;
}
