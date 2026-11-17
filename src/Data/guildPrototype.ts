import type { Adventurer, GuildRequest, GuildState } from "@/Types/guild";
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
export function teamReadiness(members: Adventurer[], request: GuildRequest) {
  if (!members.length) return 0;
  const score =
    members.reduce((total, member) => {
      const core =
        member.job === "Warrior"
          ? member.attributes.strength
          : member.job === "Archer"
            ? member.attributes.agility
            : member.job === "Mage"
              ? member.attributes.intelligence
              : member.attributes.willpower;
      return (
        total +
        core * 0.45 +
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
