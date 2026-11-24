import { effectiveAttributes } from "./equipment";
import { moodReadiness } from "./memberCondition";
import { techniqueTaskBonus, type TaskSpecialty } from "./memberSkills";
import type {
  Adventurer,
  Attribute,
  GuildEquipment,
  GuildRequest,
  GuildState,
} from "@/Types/guild";
import { encounterAdvantage } from "@/Data/monsters";
import { usesStarterScale } from "./memberBalance";

export const JOB_LABELS = {
  Warrior: "Warrior",
  Archer: "Archer",
  Mage: "Mage",
  Priest: "Priest",
};
export const STATUS_LABELS = {
  dead: "Fallen",
  ready: "Ready",
  expedition: "On expedition",
  academy: "At academy",
  treatment: "In treatment",
  rest: "Resting",
};
export const KIND_LABELS = {
  story: "Main story",
  hunt: "Hunt",
  escort: "Escort",
  exploration: "Exploration",
  gathering: "Gathering",
  support: "Assistance",
};
export const ATTRIBUTE_LABELS = {
  strength: "Strength",
  agility: "Agility",
  vitality: "Vitality",
  intelligence: "Intelligence",
  willpower: "Willpower",
  perception: "Perception",
};
export const roman = (rank: number) =>
  ["—", "I", "II", "III", "IV", "V"][rank] ?? String(rank);
export { formatMoney } from "./currency";
export const dailyUpkeep = (state: Pick<GuildState, "members">) =>
  state.members.filter((member) => member.status !== "dead").length * 18;
import { MIN_DEPLOY_STAMINA } from "./memberCondition";
export const canDeploy = (member: Adventurer) =>
  member.status === "ready" &&
  member.health >= 70 &&
  100 - member.fatigue >= MIN_DEPLOY_STAMINA &&
  !member.injury &&
  !member.death;
export function taskProfile(request: GuildRequest): {
  label: string;
  specialty: TaskSpecialty;
  weights: Partial<Record<Attribute, number>>;
} {
  if (request.forestAction === "suppress")
    return {
      label: "Fire suppression and firebreaks",
      specialty: "labor",
      weights: {
        vitality: 0.3,
        strength: 0.25,
        intelligence: 0.2,
        perception: 0.15,
        willpower: 0.1,
      },
    };
  if (request.epidemicAction === "purify")
    return {
      label: "Purification",
      specialty: "purification",
      weights: { intelligence: 0.55, willpower: 0.45 },
    };
  if (request.epidemicAction === "care")
    return {
      label: "Treatment",
      specialty: "healing",
      weights: { intelligence: 0.45, willpower: 0.4, perception: 0.15 },
    };
  if (request.epidemicAction === "investigate")
    return {
      label: "Investigation",
      specialty: "scouting",
      weights: { perception: 0.55, intelligence: 0.45 },
    };
  if (
    request.epidemicAction === "cleanup" ||
    request.epidemicAction === "water"
  )
    return {
      label: "Fieldwork",
      specialty: "labor",
      weights: { vitality: 0.45, strength: 0.35, willpower: 0.2 },
    };
  if (request.kind === "escort")
    return {
      label: "Escort",
      specialty: "escort",
      weights: {
        perception: 0.35,
        vitality: 0.3,
        strength: 0.2,
        agility: 0.15,
      },
    };
  if (request.id.startsWith("local-lost-cat-"))
    return {
      label: "Search and capture",
      specialty: "scouting",
      weights: { agility: 0.6, perception: 0.4 },
    };
  if (
    request.id.startsWith("local-materials-") ||
    request.id.startsWith("local-market-help-") ||
    request.institutionId === "ironroot"
  )
    return {
      label: "Material handling",
      specialty: "labor",
      weights: { strength: 0.55, vitality: 0.45 },
    };
  if (request.kind === "gathering")
    return {
      label: "Gathering",
      specialty: "scouting",
      weights: { perception: 0.5, intelligence: 0.3, agility: 0.2 },
    };
  if (request.kind === "exploration")
    return {
      label: "Exploration",
      specialty: "scouting",
      weights: { perception: 0.5, agility: 0.3, intelligence: 0.2 },
    };
  if (request.kind === "support")
    return {
      label: "Practical assistance",
      specialty: "labor",
      weights: { strength: 0.4, vitality: 0.4, perception: 0.2 },
    };
  return {
    label: "Combat",
    specialty: "escort",
    weights: { strength: 0.3, agility: 0.2, vitality: 0.3, perception: 0.2 },
  };
}
export function teamReadiness(
  members: Adventurer[],
  request: GuildRequest,
  equipment: GuildEquipment[] = [],
) {
  if (!members.length) return 0;
  const score =
    members.reduce((total, member) => {
      const task = taskProfile(request);
      const attributes = effectiveAttributes(member, equipment);
      const rawCore = Object.entries(task.weights).reduce(
        (sum, [key, weight]) => sum + attributes[key as Attribute] * weight,
        0,
      );
      // Task readiness remains a percentage even though attributes use small numbers.
      const core = usesStarterScale(member)
        ? Math.min(100, rawCore * 15)
        : rawCore;
      return (
        total +
        core * 0.45 +
        techniqueTaskBonus(member, task.specialty) +
        member.health * 0.2 +
        moodReadiness(member.mood) * 0.2 +
        (100 - member.fatigue) * 0.15
      );
    }, 0) / members.length;
  const variety = new Set(members.map((member) => member.job)).size * 3;
  return Math.max(
    5,
    Math.min(
      98,
      Math.round(
        score +
          variety +
          encounterAdvantage(members, request) -
          Math.max(0, request.partySize - members.length) * 22,
      ),
    ),
  );
}
