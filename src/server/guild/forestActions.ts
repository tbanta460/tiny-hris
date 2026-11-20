import type { GuildRequest, GuildState } from "@/Types/guild";
import type { ForestFire } from "@/Types/forest";
import { forestZone } from "@/Data/forests";

export function closeForestRequests(
  state: GuildState,
  matches: (request: GuildRequest) => boolean,
  day: number,
  except?: string,
) {
  for (const request of state.requests) {
    if (
      request.id === except ||
      !matches(request) ||
      !["open", "active"].includes(request.status)
    )
      continue;
    request.status = "expired";
    for (const expedition of state.expeditions)
      if (
        expedition.requestId === request.id &&
        expedition.status === "active" &&
        expedition.objectiveResolvedDay === undefined
      ) {
        expedition.outcome = "cancelled";
        expedition.objectiveResolvedDay = day;
      }
  }
}

export function extinguishForestFire(
  state: GuildState,
  fire: ForestFire,
  day: number,
  admin = false,
) {
  if (fire.extinguishedDay !== undefined) return;
  fire.intensity = 0;
  fire.status = "recovering";
  fire.extinguishedDay = day;
  fire.adminStopped = admin;
  closeForestRequests(
    state,
    (request) =>
      request.forestFireId === fire.id && request.forestAction === "suppress",
    day,
  );
  const system = state.eventSystem;
  if (
    !admin &&
    fire.handledDay !== undefined &&
    system &&
    !system.rewardedEvents.includes(fire.id)
  ) {
    system.rewardedEvents.push(fire.id);
    system.guildXp += { low: 40, medium: 65, high: 100 }[fire.initialTier];
  }
  for (const item of state.forests?.schedule ?? [])
    if (item.fireId === fire.id) item.status = "done";
  const zone = forestZone(fire.zoneId)!;
  state.reports.unshift({
    id: `${fire.id}-extinguished`,
    day,
    title: `Fire at ${zone.name} extinguished`,
    body: `The fire has stopped. Forest damage of ${state.forests!.zones[zone.id].damage.toFixed(1)}% still requires recovery.${fire.migrationId ? " Groups that already left the habitat must still be handled." : " No groups left the habitat."}${admin ? " Admin extinguishing grants no EXP." : ""}`,
    type: "world",
    unread: true,
    locationIds: [zone.locationId, zone.regionId],
    eventId: fire.id,
    areas: ["food", "health", "access", "livelihood"],
  });
}

export function forestObjectiveAvailable(
  state: GuildState,
  request: GuildRequest,
) {
  if (request.forestAction === "suppress")
    return (
      state.forests?.fires.some(
        (fire) => fire.id === request.forestFireId && fire.status === "burning",
      ) ?? false
    );
  if (request.forestAction === "intercept")
    return (
      state.forests?.migrations.some(
        (group) =>
          group.id === request.forestMigrationId && group.status === "moving",
      ) ?? false
    );
  return true;
}

export function resolveForestObjective(
  state: GuildState,
  request: GuildRequest,
  day: number,
) {
  if (!forestObjectiveAvailable(state, request))
    return "This forest threat has changed or has already been handled.";
  if (request.forestAction === "suppress") {
    const fire = state.forests!.fires.find(
      (fire) => fire.id === request.forestFireId,
    )!;
    const expedition = state.expeditions.find(
      (entry) => entry.requestId === request.id && entry.status === "active",
    )!;
    const crew = expedition.memberIds.filter((id) =>
      state.members.some(
        (member) => member.id === id && member.status !== "dead",
      ),
    ).length;
    fire.handledDay = day;
    fire.intensity = Math.max(0, fire.intensity - (45 + crew * 10));
    fire.status = "contained";
    const zone = forestZone(fire.zoneId)!;
    state.reports.unshift({
      id: `${fire.id}-contained`,
      day,
      title: `Fire at ${zone.name} was contained`,
      body: "The team built firebreaks and assisted the rangers. Fire spread and migration pressure have stopped. Local rangers continue extinguishing the fire while the team prepares to return.",
      type: "world",
      unread: true,
      eventId: fire.id,
      locationIds: [zone.locationId, zone.regionId],
      areas: ["health", "livelihood"],
    });
    // Preserve the successful job while closing any duplicate offers.
    request.status = "completed";
    closeForestRequests(
      state,
      (item) =>
        item.forestFireId === fire.id && item.forestAction === "suppress",
      day,
      request.id,
    );
    if (fire.intensity === 0) extinguishForestFire(state, fire, day);
  } else if (request.forestAction === "intercept") {
    const group = state.forests!.migrations.find(
      (group) => group.id === request.forestMigrationId,
    )!;
    group.status = "resolved";
    group.resolvedDay = day;
    closeForestRequests(
      state,
      (item) => item.forestMigrationId === group.id,
      day,
      request.id,
    );
    const zone = forestZone(group.zoneId)!;
    state.reports.unshift({
      id: `${group.id}-intercepted`,
      day,
      title: "Migrating group intercepted",
      body: `${group.count} monsters from ${zone.name} were intercepted before reaching the settlement. The original fire still needs attention if it remains active.`,
      type: "world",
      unread: true,
      eventId: group.fireId,
      locationIds: [zone.locationId, zone.regionId],
      areas: ["safety", "access"],
    });
  }
  return null;
}
