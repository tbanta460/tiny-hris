import type { Adventurer, GuildRequest } from "@/Types/guild";
import { isEventWork, requiredLeaderRank } from "./memberProgression";
import { monsterById } from "./monsters";
import { requestTravel } from "./travel";

export const QUEST_BALANCE_VERSION = 1;
export { MIN_DEPLOY_STAMINA } from "./memberCondition";
export const DAILY_ROUTINE_TRUST_CAP = 1;
export const DAILY_ASSIGNMENT_TRUST_CAP = 3;
export const isRoutineRequest = (r: GuildRequest) =>
  !isEventWork(r) &&
  !r.encounter &&
  (r.id.startsWith("local-") || r.id.startsWith("institution-"));
export const questDifficulty = (r: GuildRequest) =>
  isEventWork(r)
    ? { low: 1, medium: 2, high: 3 }[r.eventPriority ?? "low"]
    : Math.max(1, requiredLeaderRank(r));

export function assignmentBenefits(r: GuildRequest) {
  const rank = questDifficulty(r),
    routine = isRoutineRequest(r);
  return {
    levelXp: routine ? 10 : [0, 14, 24, 40, 62, 90][rank],
    rankXp: routine ? 6 : [0, 8, 11, 15, 19, 24][rank],
    guildXp: routine ? 2 : [0, 5, 8, 12, 18, 25][rank],
    publicTrust: routine ? 0.25 : [0, 0.5, 1, 1.5, 2, 3][rank],
    moodSuccess: routine ? 0 : 2,
    moodFailure: routine ? -2 : -5,
  };
}
export function assignmentFatigue(
  r: GuildRequest,
  durationDays?: number,
  workDays?: number,
) {
  const travel = requestTravel(r),
    work = Math.max(1, workDays ?? r.workDays ?? 1);
  const duration = Math.max(
    1,
    durationDays ?? travel?.durationDays ?? r.duration,
  );
  const travelDays = Math.max(0, duration - work);
  const hazard =
    r.epidemicAction || r.forestAction ? questDifficulty(r) * 3 : 0;
  return Math.min(
    60,
    (r.encounter ? 12 : 6) +
      questDifficulty(r) * 2 +
      work * 4 +
      travelDays * 3 +
      hazard,
  );
}
export function assignmentTrust(
  member: Adventurer,
  r: GuildRequest,
  success: boolean,
) {
  if (!success) return -3;
  return !isEventWork(r) && underRankAssignments(member, r) >= 3 ? -2 : 1;
}

export function underRankAssignments(
  member: Adventurer,
  request: GuildRequest,
) {
  if (isEventWork(request)) return member.underRankAssignments ?? 0;
  return member.rank >= questDifficulty(request) + 2
    ? Math.min(3, (member.underRankAssignments ?? 0) + 1)
    : 0;
}

export function assignmentMoodGain(member: Adventurer, request: GuildRequest) {
  return !isEventWork(request) && member.rank >= questDifficulty(request) + 2
    ? 0
    : assignmentBenefits(request).moodSuccess;
}

export function assignmentRankXp(member: Adventurer, r: GuildRequest) {
  return Math.max(
    2,
    assignmentBenefits(r).rankXp -
      Math.max(0, member.rank - questDifficulty(r)) * 2,
  );
}

/** Quote once while open. Accepted jobs retain their posted reward and terms. */
export function balanceOpenRequest(request: GuildRequest): GuildRequest {
  if (request.status !== "open" || request.kind === "story") return request;
  const r = { ...request, balanceVersion: QUEST_BALANCE_VERSION as 1 };
  const rank = questDifficulty(r),
    benefits = assignmentBenefits(r);
  r.guildXpReward = benefits.guildXp;
  if (!r.encounter && !isEventWork(r)) return r;
  // Imports retain their authored purchase price and shipment terms.
  if (r.eventAction === "relief") return r;
  const monster = r.encounter && monsterById(r.encounter.monsterId);
  const team = Math.max(
    r.partySize,
    r.suggestedTeamSize ?? Math.min(4, monster?.tier ?? rank),
  );
  const days = requestTravel(r)?.durationDays ?? r.duration;
  const memberDays = team * Math.max(1, days);
  const care = r.encounter ? team * rank * 8 : team * rank * 3;
  const margin = [0, 28, 38, 48, 60, 75][rank] * memberDays;
  const minimum =
    Math.ceil((memberDays * 18 + r.cost + care + margin) / 0.7 / 10) * 10;
  return { ...r, suggestedTeamSize: team, reward: Math.max(r.reward, minimum) };
}
