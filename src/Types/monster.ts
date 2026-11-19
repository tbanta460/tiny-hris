import type { AdventurerJob, BattleStats, CommunityArea } from "./guild";

export type SkillCondition = "always" | "outnumbering";
export type MonsterCombatEffect =
  | {
      kind: "poison";
      percent: number;
      when: SkillCondition;
      counter: { job: AdventurerJob; mitigation: number };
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
      counter: { job: AdventurerJob; mitigation: number };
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
  | "medicinal-plants-present";

// Capacity modifiers describe one affected site/route, never a direct daily
// subtraction from a settlement score. A future daily simulation owns their use.
export interface MonsterWorldEffect {
  id: string;
  name: string;
  trigger: "while-active";
  target:
    | "farmland"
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
    | { kind: "exposure"; hazard: "poison" | "disease"; severity: number };
  description: string;
}

export interface MonsterDefinition {
  id: string;
  name: string;
  prototype: true;
  role: string;
  element: "Netral" | "Tanah" | "Air" | "Angin";
  grouping: "Bergerombol" | "Soliter" | "Keluarga kecil";
  habitats: string[];
  traits: string[];
  behavior: string;
  combat: { movement: "ground" | "flying"; distance: number };
  temperament: {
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
