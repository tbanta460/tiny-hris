import type { GuildRequest, GuildState } from "@/Types/guild";
import type { ForestFire, ForestZoneId } from "@/Types/forest";
import type { AttackTier } from "@/Types/monsterAttack";
import { calendarAt } from "@/Data/calendar";
import {
  forestZone,
  forestZones,
  forestTier,
  newForestSystem,
  generateForestSchedule,
  forestTierLabel,
  forestResponse,
} from "@/Data/forests";
import { monsterById } from "@/Data/monsters";
import { seededRandom, seedFromString } from "@/Data/monsterAttack";
import { requestTravel } from "@/Data/travel";
import { triggerMonsterAttack } from "./monsterAttack";
import { closeForestRequests, extinguishForestFire } from "./forestActions";

const clamp = (value: number) =>
  Math.round(Math.max(0, Math.min(100, value)) * 10) / 10;
export function initializeForests(state: GuildState, seed: number): GuildState {
  if (!state.eventSystem || state.forests) return state;
  const forests = newForestSystem(seed, state.day);
  generateForestSchedule(
    forests,
    state.day,
    state.eventSystem.guildXp,
    state.day + 1,
  );
  return { ...state, forests };
}
function report(
  state: GuildState,
  fire: ForestFire,
  id: string,
  title: string,
  body: string,
  day = state.day,
) {
  if (state.reports.some((entry) => entry.id === id)) return;
  const zone = forestZone(fire.zoneId)!;
  state.reports.unshift({
    id,
    day,
    title,
    body,
    type: "world",
    unread: true,
    eventId: fire.id,
    locationIds: [zone.locationId, zone.regionId],
    areas: ["food", "health", "access", "livelihood"],
  });
}
function updateFireRequest(state: GuildState, fire: ForestFire) {
  const zone = forestZone(fire.zoneId)!;
  const tier = forestTier(fire.intensity);
  const config = forestResponse[tier];
  const old = state.requests.find(
    (request) => request.id === `suppress-${fire.id}`,
  );
  if (old?.status === "active") {
    old.eventPriority = tier;
    return;
  }
  if (old && old.status !== "open") return;
  const request: GuildRequest = {
    id: `suppress-${fire.id}`,
    title: `Suppress the fire at ${zone.name}`,
    kind: "support",
    rank: "I",
    location: zone.name,
    locationId: zone.locationId,
    issuer: "Forest Rangers & Valencia Council",
    description:
      "Build firebreaks and supply water to prevent the fire from spreading.",
    briefing: `The fire may grow before the team arrives. Members need strength for firebreaks, smoke endurance, and healing support. Intervention is assessed at the site; accepting the request alone does not stop the fire. ${zone.description}`,
    reward: config.reward,
    cost: config.cost,
    duration: 3,
    workDays: 1,
    partySize: config.size,
    recommended: config.readiness,
    traits: ["Support", "Endurance"],
    postedDay: old?.postedDay ?? state.day,
    status: "open",
    threatReduction: 0,
    forestFireId: fire.id,
    forestZoneId: zone.id,
    forestAction: "suppress",
    eventPriority: tier,
    guildXpReward: 20,
  };
  const travel = requestTravel(request, Object.keys(state.world.discovered));
  if (travel) request.duration = travel.durationDays;
  if (old) Object.assign(old, request);
  else state.requests.push(request);
}

export function triggerForestFire(
  state: GuildState,
  zoneId: ForestZoneId,
  tier: AttackTier,
  forced = false,
) {
  const system = state.forests;
  const zone = forestZone(zoneId);
  if (!system || !zone || !["low", "medium", "high"].includes(tier))
    return "Invalid forest zone or fire severity.";
  if (
    system.fires.some(
      (fire) =>
        fire.zoneId === zoneId &&
        ["burning", "contained"].includes(fire.status),
    )
  )
    return "This zone already has an active fire.";
  if (!forced) {
    const date = calendarAt(state.day);
    if (
      !["summer", "autumn"].includes(date.season.id) ||
      system.dryDays < 3 ||
      system.zones[zoneId].dryness <
        (zone.waterAccess === "near"
          ? 70
          : zone.waterAccess === "moderate"
            ? 60
            : 50)
    )
      return "Waiting for a suitable season and sufficiently dry forest conditions.";
    if (
      system.fires.some(
        (fire) => fire.zoneId === zoneId && state.day - fire.startDay < 10,
      )
    )
      return "This zone is still within its 10-day fire cooldown.";
  }
  const travel = requestTravel(
    { locationId: zone.locationId, workDays: 1 },
    Object.keys(state.world.discovered),
  );
  const fire: ForestFire = {
    id: `forest-fire-${++system.serial}`,
    zoneId,
    initialTier: tier,
    intensity: { low: 20, medium: 45, high: 75 }[tier],
    pressure: 0,
    startDay: state.day,
    graceUntil: state.day + (travel?.oneWayDays ?? 2) + 1,
    status: "burning",
    forced,
  };
  system.fires.push(fire);
  system.zones[zoneId].damage = Math.max(
    system.zones[zoneId].damage,
    { low: 5, medium: 15, high: 30 }[tier],
  );
  updateFireRequest(state, fire);
  report(
    state,
    fire,
    `${fire.id}-start`,
    `Fire in ${zone.name}`,
    `Fire ${forestTierLabel[tier].toLowerCase()} detected. Rangers request guild assistance. ${zone.description} A rapid response can reduce monster displacement.`,
  );
  return null;
}

export function createForestMigration(
  state: GuildState,
  fire: ForestFire,
  day = state.day,
) {
  const system = state.forests!;
  if (fire.status !== "burning")
    return "Migration can only be triggered while the fire is active.";
  if (fire.migrationId)
    return "This fire’s migrating group is already recorded.";
  const zone = forestZone(fire.zoneId)!;
  const condition = system.zones[zone.id];
  const available = zone.residents.filter(
    (entry) => (condition.population[entry.monsterId] ?? 0) > 0,
  );
  if (!available.length)
    return "No habitat population is available to migrate.";
  const rng = seededRandom(system.seed ^ seedFromString(`${fire.id}-species`));
  let roll =
    rng() * available.reduce((sum, entry) => sum + entry.flightWeight, 0);
  const resident =
    available.find((entry) => {
      roll -= entry.flightWeight;
      return roll <= 0;
    }) ?? available[available.length - 1];
  const tier = forestTier(fire.intensity);
  const count = Math.min(
    condition.population[resident.monsterId],
    { low: 2, medium: 3, high: 5 }[tier],
  );
  const id = `forest-migration-${++system.serial}`;
  condition.population[resident.monsterId] -= count;
  fire.migrationId = id;
  system.migrations.push({
    id,
    fireId: fire.id,
    zoneId: fire.zoneId,
    monsterId: resident.monsterId,
    count,
    regionId: zone.regionId,
    siteId: zone.targetSite,
    departureDay: day,
    arrivalDay: day + zone.migrationDays,
    status: "moving",
  });
  const request: GuildRequest = {
    id: `intercept-${id}`,
    title: `Intercept the group from ${zone.name}`,
    kind: "hunt",
    rank: "I",
    location: zone.name,
    locationId: zone.locationId,
    issuer: "Forest Rangers",
    description: `${count} ${monsterById(resident.monsterId)!.name} have left their habitat and threaten nearby routes.`,
    briefing: `This group was displaced by the fire at ${zone.name}. ${resident.response} Intercept them before they reach a settlement. Their numbers are fixed and do not increase daily.`,
    encounter: { monsterId: resident.monsterId, count },
    reward: 180 + count * 30,
    cost: 20 + count * 5,
    duration: 3,
    workDays: 1,
    recommended: 0,
    partySize: count >= 4 ? 2 : 1,
    traits: ["Observation", "Defense"],
    postedDay: day,
    status: "open",
    threatReduction: 0,
    forestFireId: fire.id,
    forestMigrationId: id,
    forestZoneId: zone.id,
    forestAction: "intercept",
    eventPriority: tier,
    guildXpReward: 20,
  };
  const travel = requestTravel(request, Object.keys(state.world.discovered));
  if (travel) request.duration = travel.durationDays;
  state.requests.push(request);
  report(
    state,
    fire,
    `${id}-departure`,
    `Monsters leave ${zone.name}`,
    `${count} ${monsterById(resident.monsterId)!.name} have left the forest. They first threaten ${zone.locationId === "emberfall" ? "mine workers and ore shipments" : "nearby forest routes"}. An interception request is available.`,
    day,
  );
  return null;
}

export function adminExtinguishForest(state: GuildState, id: string) {
  const fire = state.forests?.fires.find(
    (fire) => fire.id === id && ["burning", "contained"].includes(fire.status),
  );
  if (!fire) return "Active fire not found.";
  fire.handledDay = state.day;
  extinguishForestFire(state, fire, state.day, true);
  return null;
}

export function advanceForestWorld(state: GuildState) {
  const system = state.forests;
  if (!system || system.lastDay >= state.day) return state;
  const day = state.day;
  system.lastDay = day;
  const season = calendarAt(day).season.id;
  const weather = seededRandom(
    system.seed ^ seedFromString(`forest-weather-${day}`),
  )();
  system.weather =
    weather < { spring: 0.45, summer: 0.12, autumn: 0.3, winter: 0.28 }[season]
      ? "rain"
      : "dry";
  system.dryDays = system.weather === "rain" ? 0 : system.dryDays + 1;
  for (const zone of forestZones) {
    const condition = system.zones[zone.id];
    condition.dryness = clamp(
      condition.dryness +
        (system.weather === "rain"
          ? -20
          : { spring: 3, summer: 8, autumn: 4, winter: 2 }[season] -
            (zone.waterAccess === "near"
              ? 3
              : zone.waterAccess === "moderate"
                ? 1
                : 0)),
    );
    const active = system.fires.some(
      (fire) =>
        fire.zoneId === zone.id &&
        ["burning", "contained"].includes(fire.status),
    );
    if (
      !active &&
      !system.fires.some(
        (fire) => fire.zoneId === zone.id && fire.extinguishedDay === day,
      )
    )
      condition.damage = clamp(condition.damage - 4);
  }
  generateForestSchedule(system, day, state.eventSystem?.guildXp ?? 0);
  if (state.eventSystem?.schedulingEnabled)
    for (const entry of system.schedule) {
      if (entry.status !== "scheduled" || entry.plannedDay > day) continue;
      if (day > entry.windowEnd) {
        entry.status = "skipped";
        entry.reason = "The window passed without suitable conditions.";
        continue;
      }
      const error = triggerForestFire(state, entry.zoneId, entry.tier);
      if (error) {
        entry.reason = error;
        continue;
      }
      entry.status = "active";
      entry.fireId = system.fires[system.fires.length - 1].id;
      delete entry.reason;
    }
  for (const fire of system.fires) {
    const zone = forestZone(fire.zoneId)!;
    const condition = system.zones[zone.id];
    if (fire.status === "contained" && fire.handledDay! < day) {
      fire.intensity = clamp(fire.intensity - 35);
      if (fire.intensity === 0)
        extinguishForestFire(state, fire, day, fire.adminStopped);
    } else if (fire.status === "burning" && fire.startDay < day) {
      const before = forestTier(fire.intensity);
      fire.intensity = clamp(
        fire.intensity +
          (system.weather === "rain" ? -4 : 5 + condition.dryness * 0.06),
      );
      if (fire.intensity === 0) {
        extinguishForestFire(state, fire, day);
        continue;
      }
      condition.damage = clamp(
        condition.damage + Math.max(0.5, fire.intensity / 22),
      );
      if (day > fire.graceUntil)
        fire.pressure = clamp(
          fire.pressure +
            fire.intensity * 0.12 +
            Math.min(12, (day - fire.graceUntil) * 3),
        );
      updateFireRequest(state, fire);
      if (before !== forestTier(fire.intensity))
        report(
          state,
          fire,
          `${fire.id}-escalated-${forestTier(fire.intensity)}`,
          `Fire at ${zone.name} is spreading`,
          `The fire is now ${forestTierLabel[forestTier(fire.intensity)].toLowerCase()}. Forest damage and team requirements have increased.`,
          day,
        );
      if (!fire.migrationId && fire.pressure >= 45) {
        const rng = seededRandom(
          system.seed ^ seedFromString(`${fire.id}-migration-${day}`),
        );
        if (rng() < Math.min(0.95, fire.pressure / 100))
          createForestMigration(state, fire, day);
      }
    }
    if (fire.status === "recovering" && condition.damage === 0) {
      fire.status = "resolved";
      fire.resolvedDay = day;
      report(
        state,
        fire,
        `${fire.id}-recovered`,
        `${zone.name} is usable again`,
        "Forest access and resources recover gradually. Departed populations are not automatically replenished.",
        day,
      );
    }
  }
  for (const group of system.migrations) {
    if (group.status === "attacking") {
      const attack = state.eventSystem?.attacks.find(
        (attack) => attack.id === group.attackId,
      );
      if (attack?.status === "resolved") {
        group.status = "resolved";
        group.resolvedDay = day;
      }
      continue;
    }
    if (
      group.status !== "moving" ||
      group.arrivalDay > day ||
      !state.eventSystem
    )
      continue;
    const fire = system.fires.find((fire) => fire.id === group.fireId)!;
    const tier: AttackTier =
      group.count <= 2 ? "low" : group.count <= 4 ? "medium" : "high";
    const error = triggerMonsterAttack(
      state,
      group.regionId,
      group.siteId,
      tier,
      false,
      group.monsterId,
      { migrationId: group.id, count: group.count },
    );
    if (error) continue; // Keep the group interceptable; never overwrite another occupation.
    group.status = "attacking";
    group.attackId =
      state.eventSystem.attacks[state.eventSystem.attacks.length - 1].id;
    closeForestRequests(
      state,
      (request) => request.forestMigrationId === group.id,
      day,
    );
    report(
      state,
      fire,
      `${group.id}-arrival`,
      "Migrating monsters reach a settlement",
      `${group.count} ${monsterById(group.monsterId)!.name} of ${forestZone(group.zoneId)!.name} began occupying a community site. An assault response request is available; extinguishing the original fire does not defeat this group.`,
      day,
    );
  }
  return state;
}
