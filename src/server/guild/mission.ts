import type { Expedition, GuildRequest, GuildState } from "@/Types/guild";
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
        cause: `Gugur saat ${request.title}`,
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
          ? "Cedera kritis · berhasil dievakuasi, membutuhkan perawatan"
          : "Cedera penugasan · membutuhkan perawatan";
    }
  }
  expedition.casualtyIds = dead;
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
        ? `Korban dalam ${request.title}`
        : `Anggota kritis berhasil dievakuasi`,
      body: `${dead.length ? `${dead.map((id) => state.members.find((member) => member.id === id)!.name).join(", ")} gugur. Kematian bersifat permanen. ` : ""}${plan.risks
        .filter((risk) => risk.critical && !dead.includes(risk.memberId))
        .map(
          (risk) =>
            state.members.find((member) => member.id === risk.memberId)!.name,
        )
        .join(
          ", ",
        )}${plan.risks.some((risk) => risk.critical && !dead.includes(risk.memberId)) ? " membutuhkan perawatan setelah kembali." : ""}`,
      type: "health",
      unread: true,
      memberIds: expedition.memberIds,
      locationIds: request.locationId ? [request.locationId] : undefined,
    });
  return good;
}
