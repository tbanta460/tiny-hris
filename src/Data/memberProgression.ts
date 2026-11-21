import type { Adventurer, GuildRequest } from "@/Types/guild";
import { usesStarterScale, MEMBER_LEVEL_CAP } from "./memberBalance";

export const rankProgress = (member: Adventurer) => member.rankXp ?? member.xp;
export const levelRequirement = (level: number) => 100 + (level - 1) * 15;
export const isEventWork = (request: GuildRequest) =>
  !!(
    request.eventId ||
    request.eventAction ||
    request.epidemicId ||
    request.epidemicAction ||
    request.forestAction ||
    request.remainsId ||
    request.resolveIncidentIds?.length ||
    request.kind === "story"
  );
export function requiredLeaderRank(request: GuildRequest) {
  if (isEventWork(request)) return 0;
  return ["", "I", "II", "III", "IV", "V"].indexOf(request.rank) > 0
    ? ["", "I", "II", "III", "IV", "V"].indexOf(request.rank)
    : 1;
}
export const teamCertified = (members: Adventurer[], request: GuildRequest) =>
  requiredLeaderRank(request) === 0 ||
  members.some((member) => member.rank >= requiredLeaderRank(request));
export function certificationReward(member: Adventurer, request: GuildRequest) {
  const difficulty = isEventWork(request)
    ? { low: 1, medium: 2, high: 3 }[request.eventPriority ?? "low"]
    : requiredLeaderRank(request);
  return Math.max(3, 18 + (difficulty - member.rank) * 6);
}
export function addCertification(
  member: Adventurer,
  amount: number,
  training = false,
): Adventurer {
  const current = rankProgress(member);
  const gain =
    member.rank >= 5
      ? 0
      : Math.max(
          0,
          Math.min(
            amount,
            100 - current,
            training ? 30 - (member.trainingRankXp ?? 0) : 100,
          ),
        );
  return {
    ...member,
    xp: current + gain,
    rankXp: current + gain,
    trainingRankXp: (member.trainingRankXp ?? 0) + (training ? gain : 0),
  };
}
export function addLevelExperience(
  member: Adventurer,
  amount: number,
): Adventurer {
  let level = Math.max(1, Math.min(MEMBER_LEVEL_CAP, member.level));
  let levelXp = (member.levelXp ?? 0) + Math.max(0, amount);
  while (level < MEMBER_LEVEL_CAP && levelXp >= levelRequirement(level)) {
    levelXp -= levelRequirement(level);
    level++;
  }
  return { ...member, level, levelXp: level >= MEMBER_LEVEL_CAP ? 0 : levelXp };
}
export function examReadiness(member: Adventurer) {
  const a = member.attributes;
  const score = Math.round(
    member.job === "Warrior"
      ? a.strength * 0.6 + a.vitality * 0.4
      : member.job === "Archer"
        ? a.agility * 0.5 + a.perception * 0.5
        : member.job === "Mage"
          ? a.intelligence * 0.7 + a.willpower * 0.3
          : a.willpower * 0.6 + a.intelligence * 0.4,
  );
  const required = usesStarterScale(member)
    ? 3 + member.rank
    : 50 + member.rank * 7;
  const field = rankProgress(member) - (member.trainingRankXp ?? 0);
  return {
    score,
    required,
    field,
    eligible:
      member.rank < 5 &&
      member.status === "ready" &&
      member.health >= 70 &&
      !member.injury &&
      member.fatigue <= 60 &&
      rankProgress(member) >= 100 &&
      field >= 70 &&
      score >= required,
  };
}
