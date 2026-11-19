import { effectiveAttributes } from "./equipment";
import { techniqueTaskBonus, type TaskSpecialty } from "./memberSkills";
import type {
  Adventurer,
  Attribute,
  GuildEquipment,
  GuildRequest,
  GuildState,
} from "@/Types/guild";
import { encounterAdvantage } from "@/Data/monsters";

export const JOB_LABELS = {
  Warrior: "Warrior",
  Archer: "Archer",
  Mage: "Mage",
  Priest: "Priest",
};
export const STATUS_LABELS = {
  dead: "Gugur",
  ready: "Siap bertugas",
  expedition: "Dalam ekspedisi",
  academy: "Di akademi",
  treatment: "Dalam perawatan",
  rest: "Beristirahat",
};
export const KIND_LABELS = {
  story: "Cerita utama",
  hunt: "Perburuan",
  escort: "Pengawalan",
  exploration: "Eksplorasi",
  gathering: "Pengumpulan",
  support: "Penanganan",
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
export const formatGold = (amount: number) =>
  new Intl.NumberFormat("id-ID").format(amount);
export const dailyUpkeep = (state: Pick<GuildState, "members">) =>
  state.members.filter((member) => member.status !== "dead").length * 18;
export const canDeploy = (member: Adventurer) =>
  member.status === "ready" &&
  member.health >= 70 &&
  !member.injury &&
  !member.death;
export function taskProfile(request: GuildRequest): {
  label: string;
  specialty: TaskSpecialty;
  weights: Partial<Record<Attribute, number>>;
} {
  if (request.forestAction === "suppress")
    return {
      label: "Pemadaman dan batas api",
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
      label: "Pemurnian",
      specialty: "purification",
      weights: { intelligence: 0.55, willpower: 0.45 },
    };
  if (request.epidemicAction === "care")
    return {
      label: "Perawatan",
      specialty: "healing",
      weights: { intelligence: 0.45, willpower: 0.4, perception: 0.15 },
    };
  if (request.epidemicAction === "investigate")
    return {
      label: "Penyelidikan",
      specialty: "scouting",
      weights: { perception: 0.55, intelligence: 0.45 },
    };
  if (
    request.epidemicAction === "cleanup" ||
    request.epidemicAction === "water"
  )
    return {
      label: "Kerja lapangan",
      specialty: "labor",
      weights: { vitality: 0.45, strength: 0.35, willpower: 0.2 },
    };
  if (request.kind === "escort")
    return {
      label: "Pengawalan",
      specialty: "escort",
      weights: {
        perception: 0.35,
        vitality: 0.3,
        strength: 0.2,
        agility: 0.15,
      },
    };
  if (request.kind === "gathering")
    return {
      label: "Pengumpulan",
      specialty: "scouting",
      weights: { perception: 0.5, intelligence: 0.3, agility: 0.2 },
    };
  if (request.kind === "exploration")
    return {
      label: "Penjelajahan",
      specialty: "scouting",
      weights: { perception: 0.5, agility: 0.3, intelligence: 0.2 },
    };
  return {
    label: "Pertempuran",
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
      const core = Object.entries(task.weights).reduce(
        (sum, [key, weight]) => sum + attributes[key as Attribute] * weight,
        0,
      );
      return (
        total +
        core * 0.45 +
        techniqueTaskBonus(member, task.specialty) +
        member.health * 0.2 +
        member.mood * 0.2 +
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
