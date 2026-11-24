import type { Expedition, GuildRequest, GuildState } from "@/Types/guild";
import { missionMoodLoss } from "@/Data/memberCondition";
import { seededRandom, seedFromString } from "@/Data/monsterAttack";

export function resolveMissionOutcome(
  state: GuildState,
  expedition: Expedition,
  request: GuildRequest,
  day: number,
) {
  const plan = expedition.mission;
  if (!plan) return expedition.readiness >= request.recommended;
  if (expedition.missionResolvedDay !== undefined)
    return expedition.outcome === "success";
  expedition.missionResolvedDay = day;
  const dead: string[] = [];
  for (const risk of plan.risks) {
    const member = state.members.find((entry) => entry.id === risk.memberId);
    if (!member || member.status === "dead") continue;
    const rng = seededRandom(
      (state.eventSystem?.seed ?? 1) ^
        seedFromString(`${expedition.id}-${member.id}-casualty`),
    );
    if (risk.deathChance > 0 && rng() < risk.deathChance) {
      member.status = "dead";
      member.health = 0;
      member.availableDay = undefined;
      member.injury = undefined;
      member.death = {
        day,
        requestId: request.id,
        cause: `Fell during ${request.title}`,
      };
      member.activity = member.death.cause;
      dead.push(member.id);
    } else {
      member.health = Math.max(
        risk.critical ? 10 : 1,
        member.health - risk.healthLoss,
      );
      if (risk.critical || member.health < 70)
        member.injury = risk.critical
          ? "Critical injury · evacuated, treatment required"
          : "Assignment injury · treatment required";
    }
  }
  expedition.casualtyIds = dead;
  for (const memberId of expedition.memberIds) {
    const member = state.members.find((entry) => entry.id === memberId);
    if (!member || member.status === "dead") continue;
    const risk = plan.risks.find((entry) => entry.memberId === memberId);
    member.mood = Math.max(
      0,
      member.mood -
        missionMoodLoss(
          risk?.healthLoss ?? 0,
          risk?.critical ?? false,
          dead.length > 0,
          member.fatigue,
        ),
    );
  }
  // Gear on fallen members is unavailable, rather than silently returned to stock.
  for (const item of state.equipment)
    if (item.holderId && dead.includes(item.holderId)) item.lost = true;
  const survived = expedition.memberIds.some((id) =>
    state.members.some(
      (member) => member.id === id && member.status !== "dead",
    ),
  );
  const good =
    plan.canComplete &&
    plan.likelySuccess &&
    survived &&
    expedition.readiness > 0;
  expedition.outcome = good ? "success" : "failure";
  expedition.resolutionReason = plan.reason;
  if (dead.length || plan.risks.some((risk) => risk.critical))
    state.reports.unshift({
      id: `casualties-${expedition.id}`,
      day,
      title: dead.length
        ? `Casualties during ${request.title}`
        : `Critical member evacuated`,
      body: `${dead.length ? `${dead.map((id) => state.members.find((member) => member.id === id)!.name).join(", ")} fell. Death is permanent. ` : ""}${plan.risks
        .filter((risk) => risk.critical && !dead.includes(risk.memberId))
        .map(
          (risk) =>
            state.members.find((member) => member.id === risk.memberId)!.name,
        )
        .join(
          ", ",
        )}${plan.risks.some((risk) => risk.critical && !dead.includes(risk.memberId)) ? " needs treatment after returning." : ""}`,
      type: "health",
      unread: true,
      memberIds: expedition.memberIds,
      locationIds: request.locationId ? [request.locationId] : undefined,
    });
  return good;
}
