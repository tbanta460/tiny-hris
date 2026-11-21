import type { Adventurer, GuildEquipment, GuildRequest } from "@/Types/guild";
import type { MissionOptions, MissionStance } from "@/Types/mission";
import { assessMission } from "./mission";
import { requestTravel } from "./travel";
export function missionTiming(
  members: Adventurer[],
  request: GuildRequest,
  equipment: GuildEquipment[] = [],
  stance: MissionStance = "safe",
  options?: MissionOptions,
  known?: readonly string[],
) {
  const assessment = assessMission(
    members,
    request,
    equipment,
    stance,
    undefined,
    options,
  );
  const travel = requestTravel(request, known);
  const workDays =
    assessment.workDays ??
    travel?.workDays ??
    request.workDays ??
    request.duration;
  return {
    assessment,
    workDays,
    oneWayDays: travel?.oneWayDays ?? 0,
    durationDays: travel
      ? Math.max(1, travel.roundTripDays + workDays)
      : Math.max(1, request.duration + workDays - (request.workDays ?? 1)),
  };
}
