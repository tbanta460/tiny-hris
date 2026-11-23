import { resolveMissionOutcome } from "./mission";
import { isLocalRequest } from "@/Data/localRequests";
import {
  closeForestRequests,
  forestObjectiveAvailable,
  resolveForestObjective,
} from "./forestActions";
import { forestPenalties, forestResponse, forestTier } from "@/Data/forests";
import { assessMission, missionPlan } from "@/Data/mission";
import { monsterById } from "@/Data/monsters";
import { registerBattleRemains, resolveEpidemicObjective } from "./epidemic";
import type { GuildReport, GuildRequest, GuildState } from "@/Types/guild";
import type {
  AttackRegion,
  AttackTier,
  MonsterAttack,
} from "@/Types/monsterAttack";
import { attackAreas } from "@/Types/monsterAttack";
import {
  attackProfiles,
  attackTiers,
  emptySite,
  generateSeasonSchedule,
  guildLevel,
  newEventSystem,
  profileFor,
  siteCapacity,
  siteKey,
} from "@/Data/monsterAttack";
import { localScores, locationById } from "@/Data/world";

const round = (value: number) => Math.round(value * 10) / 10;
const clamp = (value: number) => Math.max(0, Math.min(100, value));
const placeName = (region: string) => locationById(region)?.name ?? region;
const siteName = (region: string, site: string) =>
  locationById(region)?.sites.find((entry) => entry.id === site)?.name ?? site;
const population = (region: AttackRegion) => locationById(region)!.population!;

export function initializeMonsterEvents(state: GuildState, seed: number) {
  if (state.legacyScenario && state.simulationMode !== "foundation")
    return state;
  if (state.eventSystem) return state;
  const next = structuredClone(state);
  next.simulationMode = "foundation";
  next.legacyScenario = false;
  next.westernArc = {
    phase: "resolved",
    riverDay: null,
    outbreakDay: null,
    outbreakLinked: false,
  };
  next.world.incidents = next.world.incidents.map((incident) => ({
    ...incident,
    resolvedDay: incident.resolvedDay ?? next.day,
  }));
  next.world.remains = next.world.remains.map((remains) => ({
    ...remains,
    handledDay: remains.handledDay ?? next.day,
  }));
  // Archive old demo work instead of silently deleting a player's save.
  next.requests = next.requests.map((request) =>
    !request.id.startsWith("visit-") &&
    !isLocalRequest(request) &&
    request.id !== "granary-rats" &&
    request.status === "open"
      ? { ...request, status: "expired" }
      : request,
  );
  next.eventSystem = newEventSystem(
    seed,
    {
      aurelia: population("aurelia"),
      alderfall: population("alderfall"),
      willowmere: population("willowmere"),
    },
    next.day,
  );
  return next;
}

function report(
  state: GuildState,
  day: number,
  id: string,
  title: string,
  body: string,
  region: AttackRegion,
  eventId?: string,
  areas = attackAreas,
) {
  if (state.reports.some((entry) => entry.id === id)) return;
  const entry: GuildReport = {
    id,
    day,
    title,
    body,
    type: "world",
    unread: true,
    areas,
    locationIds: [region],
    ...(eventId ? { eventId } : {}),
  };
  state.reports.unshift(entry);
}

export function awardGuildXp(
  state: GuildState,
  source: string,
  amount: number,
  event = false,
  day = state.day,
) {
  const system = state.eventSystem!;
  const rewarded = event ? system.rewardedEvents : system.rewardedRequests;
  if (rewarded.includes(source)) return;
  rewarded.push(source);
  const previous = guildLevel(system.guildXp);
  system.guildXp += amount;
  const level = guildLevel(system.guildXp);
  if (level > previous)
    state.reports.unshift({
      id: `guild-level-${source}`,
      day,
      title: `Guild reached level ${level}`,
      body: `Guild experience increased by ${amount} EXP. Guild level affects the budget and severity limits of next season’s schedule.`,
      type: "guild",
      unread: true,
    });
}

function addDamage(
  state: GuildState,
  region: AttackRegion,
  siteId: string,
  amount: number,
) {
  const system = state.eventSystem!;
  const condition = (system.sites[siteKey(region, siteId)] ??= emptySite());
  const previous = condition.damage;
  condition.damage = clamp(previous + amount);
  if (
    profileFor(region)!.storageSite === siteId &&
    condition.damage > previous &&
    previous < 100
  ) {
    // Damage only destroys the newly lost fraction of storage, never the same
    // percentage of the entire reserve again on every tick.
    system.supplies[region].stock *=
      (100 - condition.damage) / (100 - previous);
  }
}

function huntRequest(state: GuildState, attack: MonsterAttack, siteId: string) {
  const id = `hunt-${attack.id}-${siteId}`;
  const existing = state.requests.find((request) => request.id === id);
  if (existing && existing.status !== "open") return;
  const config = attackTiers[attack.tier];
  const reinforcements = attack.stage;
  const count = attack.migrantCount ?? config.count + reinforcements * 2;
  const request: GuildRequest = {
    id,
    title: `Reclaim ${siteName(attack.regionId, siteId)}`,
    kind: "hunt",
    rank: reinforcements >= 2 ? "III" : config.rank,
    location: `${siteName(attack.regionId, siteId)}, ${placeName(attack.regionId)}`,
    locationId: attack.regionId,
    siteId,
    eventId: attack.id,
    eventAction: "hunt",
    issuer: `Officials at ${placeName(attack.regionId)}`,
    description:
      "Monsters occupy this site. End the occupation so residents can restore it.",
    briefing: `${attackTiers[attack.tier].label}: ${count} ${monsterById(attack.monsterId ?? "thorn-wolf")!.name} reported at the site. ${attack.migrationId ? "This is the same group displaced by the forest fire; defeating it frees every site it occupies." : reinforcements ? "Additional monsters reinforced the attack." : "Intercept the group before it spreads."} Rank is a recommendation; abilities and team composition determine readiness.`,
    encounter: {
      monsterId: attack.monsterId ?? "thorn-wolf",
      count,
    },
    reward: 240 + config.count * 30 + reinforcements * 50,
    cost: 20 + config.count * 5 + reinforcements * 10,
    duration: 3,
    workDays: 1,
    recommended: Math.min(88, config.readiness + reinforcements * 5),
    partySize: Math.min(4, config.partySize + (reinforcements >= 2 ? 1 : 0)),
    traits: ["Observation", "Defense"],
    postedDay: existing?.postedDay ?? state.day,
    status: "open",
    threatReduction: 0,
    eventPriority: reinforcements >= 2 ? "high" : attack.tier,
    guildXpReward: 25,
  };
  if (existing) Object.assign(existing, request);
  else state.requests.push(request);
}

export function triggerMonsterAttack(
  state: GuildState,
  regionId: AttackRegion,
  siteId: string,
  tier: AttackTier,
  forced: boolean,
  monsterId = "thorn-wolf",
  migration?: { migrationId: string; count: number },
) {
  if (!monsterById(monsterId)) return "Monster not found.";
  const system = state.eventSystem!;
  if (
    migration &&
    !state.forests?.migrations.some(
      (group) =>
        group.id === migration.migrationId &&
        group.status === "moving" &&
        group.monsterId === monsterId &&
        group.count === migration.count &&
        group.regionId === regionId &&
        group.siteId === siteId,
    )
  )
    return "Invalid migrating group.";
  const place = locationById(regionId);
  if (!profileFor(regionId) || !place?.sites.some((site) => site.id === siteId))
    return "Target site not found.";
  const key = siteKey(regionId, siteId);
  if (system.sites[key]?.occupiedBy)
    return "This site is already occupied. Choose another site or resolve its attack.";
  if (
    !forced &&
    !migration &&
    system.attacks.some(
      (attack) =>
        attack.regionId === regionId &&
        (attack.status === "active" || state.day - attack.startDay < 10),
    )
  )
    return "Attack delayed by a regional conflict or the 10-day cooldown.";
  const path = [
    siteId,
    ...profileFor(regionId)!.path.filter((id) => id !== siteId),
  ];
  const attack: MonsterAttack = {
    id: `attack-${++system.serial}`,
    kind: "monster-assault",
    monsterId,
    effectGroup: "destruction",
    regionId,
    tier,
    startDay: state.day,
    path,
    stage: 0,
    nextSpreadDay: state.day + 2,
    status: "active",
    forced,
    resolvedDay: null,
    ...(migration
      ? { migrationId: migration.migrationId, migrantCount: migration.count }
      : {}),
  };
  system.attacks.push(attack);
  const condition = (system.sites[key] ??= emptySite());
  condition.occupiedBy = attack.id;
  condition.clearedDay = null;
  addDamage(state, regionId, siteId, attackTiers[tier].initialDamage);
  huntRequest(state, attack, siteId);
  report(
    state,
    state.day,
    `${attack.id}-start`,
    `Monsters attack ${siteName(regionId, siteId)}`,
    `A feral group attacks ${siteName(regionId, siteId)} at ${placeName(regionId)}. Residents suspended activities at the site. The guild received a response request.`,
    regionId,
    attack.id,
  );
  return null;
}

function finishIfCleared(
  state: GuildState,
  attack: MonsterAttack,
  day: number,
  reward: boolean,
) {
  const system = state.eventSystem!;
  if (Object.values(system.sites).some((site) => site.occupiedBy === attack.id))
    return;
  attack.status = "resolved";
  if (attack.migrationId) {
    const group = state.forests?.migrations.find(
      (group) => group.id === attack.migrationId,
    );
    if (group) {
      group.status = "resolved";
      group.resolvedDay = day;
    }
  }
  attack.resolvedDay = day;
  for (const item of system.schedule)
    if (item.attackId === attack.id) item.status = "done";
  if (reward)
    awardGuildXp(state, attack.id, attackTiers[attack.tier].eventXp, true, day);
  report(
    state,
    day,
    `${attack.id}-resolved`,
    `Attack at ${placeName(attack.regionId)} stopped`,
    "All occupied sites are free. Local managers restore structural damage gradually. Battle remains still need cleanup.",
    attack.regionId,
    attack.id,
  );
}

export function adminResolveAttack(state: GuildState, id: string) {
  const attack = state.eventSystem!.attacks.find(
    (entry) => entry.id === id && entry.status === "active",
  );
  if (!attack) return "Active attack not found.";
  for (const site of Object.values(state.eventSystem!.sites))
    if (site.occupiedBy === id) {
      site.occupiedBy = null;
      site.clearedDay = state.day;
    }
  for (const request of state.requests)
    if (request.eventId === id && ["open", "active"].includes(request.status))
      request.status = "expired";
  for (const expedition of state.expeditions)
    if (
      expedition.status === "active" &&
      state.requests.some(
        (request) =>
          request.id === expedition.requestId && request.eventId === id,
      )
    ) {
      expedition.outcome = "cancelled";
      expedition.objectiveResolvedDay = state.day;
    }
  finishIfCleared(state, attack, state.day, false);
  return null;
}

export function requestRelief(state: GuildState, regionId: AttackRegion) {
  if (!profileFor(regionId)) return "Region not found.";
  if (
    state.requests.some(
      (request) =>
        request.locationId === regionId &&
        request.eventAction === "relief" &&
        ["open", "active"].includes(request.status),
    )
  )
    return "Food assistance for this region is already underway.";
  const system = state.eventSystem!;
  const id = `relief-${regionId}-${++system.serial}`;
  state.requests.push({
    id,
    title: `Escort imported food to ${placeName(regionId)}`,
    kind: "escort",
    rank: "I",
    location: placeName(regionId),
    locationId: regionId,
    eventAction: "relief",
    issuer: "Valencia Council & Merchants’ Guild",
    description: "Food from outside Valencia will replenish regional reserves.",
    briefing:
      "The council funds the food. The guild provides escorts; four working days cover preparation and delivery. Supplies arrive when the team completes the objective, before its return journey.",
    cost: 30,
    reward: 300,
    recommended: 35,
    partySize: 1,
    duration: 6,
    workDays: 4,
    traits: ["Defense", "Support"],
    postedDay: state.day,
    status: "open",
    threatReduction: 0,
    guildXpReward: 15,
    eventPriority:
      system.supplies[regionId].stock < population(regionId) * 3
        ? "high"
        : "medium",
  });
  return null;
}

// Resolve work at its destination. Return travel remains a separate period.
export function resolveEventObjectives(
  previous: GuildState,
  day: number,
): GuildState {
  const state = structuredClone(previous);
  if (!state.eventSystem) return state;
  for (const expedition of state.expeditions) {
    if (
      expedition.status !== "active" ||
      expedition.objectiveResolvedDay !== undefined ||
      expedition.objectiveDay === undefined ||
      expedition.objectiveDay > day
    )
      continue;
    const request = state.requests.find(
      (entry) => entry.id === expedition.requestId,
    );
    if (
      !request ||
      (!request.eventAction && !request.epidemicAction && !expedition.mission)
    )
      continue;
    expedition.objectiveResolvedDay = day;
    if (request.status === "expired") {
      expedition.outcome = "cancelled";
      continue;
    }
    if (!forestObjectiveAvailable(state, request)) {
      expedition.outcome = "cancelled";
      request.status = "expired";
      continue;
    }
    if (request.eventAction === "hunt") {
      const attack = state.eventSystem.attacks.find(
        (attack) => attack.id === request.eventId,
      );
      if (attack?.migrationId && attack.status !== "active") {
        expedition.outcome = "cancelled";
        request.status = "expired";
        continue;
      }
    }
    if (request.forestAction === "suppress") {
      const fire = state.forests!.fires.find(
        (fire) => fire.id === request.forestFireId,
      )!;
      const tier = forestTier(fire.intensity);
      const crew = state.members.filter((member) =>
        expedition.memberIds.includes(member.id),
      );
      expedition.mission = missionPlan(
        assessMission(
          crew,
          {
            ...request,
            eventPriority: tier,
            recommended: forestResponse[tier].readiness,
          },
          state.equipment,
          expedition.mission?.stance ?? "safe",
        ),
      );
    }
    const good = resolveMissionOutcome(state, expedition, request, day);
    expedition.outcome = good ? "success" : "failure";
    if (!good) {
      report(
        state,
        day,
        `${expedition.id}-objective`,
        `Response at ${request.title} was unsuccessful`,
        "The team could not complete the objective and is preparing to return. The threat remains; members can prepare again after returning.",
        request.locationId as AttackRegion,
        request.eventId,
      );
      continue;
    }
    if (
      request.encounter &&
      request.eventAction !== "hunt" &&
      !request.forestAction
    )
      registerBattleRemains(state, request, day);
    if (request.forestAction) {
      const reason = resolveForestObjective(state, request, day);
      if (reason) {
        expedition.outcome = "cancelled";
        request.status = "expired";
        continue;
      }
    } else if (request.epidemicAction) {
      const reason = resolveEpidemicObjective(state, request, day);
      if (reason) {
        expedition.outcome = "cancelled";
        expedition.resolutionReason = reason;
        request.status = "expired";
        state.reports.unshift({
          id: `${expedition.id}-intervention-blocked`,
          day,
          title: `${request.title} · intervention unavailable`,
          body: reason,
          type: "health",
          memberIds: expedition.memberIds,
          unread: true,
        });
        continue;
      }
    } else if (request.eventAction === "hunt") {
      const condition =
        state.eventSystem.sites[siteKey(request.locationId!, request.siteId!)];
      const attack = state.eventSystem.attacks.find(
        (entry) => entry.id === request.eventId,
      );
      if (
        !attack ||
        attack.status !== "active" ||
        condition?.occupiedBy !== attack.id
      ) {
        expedition.outcome = "cancelled";
        request.status = "expired";
        continue;
      }
      condition.occupiedBy = null;
      condition.clearedDay = day;
      if (attack.migrationId) {
        for (const occupied of Object.values(state.eventSystem.sites))
          if (occupied.occupiedBy === attack.id) {
            occupied.occupiedBy = null;
            occupied.clearedDay = day;
          }
        closeForestRequests(
          state,
          (other) => other.eventId === attack.id,
          day,
          request.id,
        );
      }
      registerBattleRemains(state, request, day);
      report(
        state,
        day,
        `${expedition.id}-objective`,
        `${siteName(attack.regionId, request.siteId!)} freed`,
        `Monsters were defeated. Remaining damage is ${condition.damage}%; recovery begins the following day. Members still need to travel home.`,
        attack.regionId,
        attack.id,
      );
      finishIfCleared(state, attack, day, true);
    } else if (request.eventAction === "relief") {
      const region = request.locationId as AttackRegion;
      const profile = profileFor(region)!;
      const access = siteCapacity(
        state.eventSystem.sites[siteKey(region, profile.accessSite)],
      );
      // An alternate route keeps relief possible even if the main gate falls.
      const deliveredDays = 5 * Math.max(0.5, access);
      state.eventSystem.supplies[region].stock +=
        population(region) * deliveredDays;
      report(
        state,
        day,
        `${expedition.id}-objective`,
        `Food shipment reaches ${placeName(region)}`,
        `The shipment adds reserves equivalent to ${round(deliveredDays)} days of consumption. ${access < 1 ? "The main route is disrupted; some supplies arrive by an alternative route." : "The shipment reached the storehouse using the main route."} Residents recover gradually; the team is still traveling home.`,
        region,
        undefined,
        ["food", "access"],
      );
    }
    request.status = "completed";
  }
  return state;
}

export function advanceMonsterWorld(
  state: GuildState,
  completed: ReadonlySet<string>,
) {
  const system = state.eventSystem!;
  const day = state.day;
  generateSeasonSchedule(system, day);
  for (const id of completed) {
    const request = state.requests.find((entry) => entry.id === id);
    awardGuildXp(state, id, request?.guildXpReward ?? 20);
  }
  if (system.schedulingEnabled)
    for (const entry of system.schedule) {
      if (entry.status !== "scheduled" || entry.plannedDay > day) continue;
      if (day > entry.windowEnd) {
        entry.status = "skipped";
        entry.reason = "The time window ended before the region was ready.";
        continue;
      }
      const reason = triggerMonsterAttack(
        state,
        entry.regionId,
        entry.siteId,
        entry.tier,
        false,
      );
      if (reason) {
        entry.reason = reason;
        continue;
      }
      entry.status = "active";
      entry.reason = null;
      entry.attackId = system.attacks[system.attacks.length - 1].id;
    }
  for (const attack of system.attacks) {
    if (attack.status !== "active") continue;
    for (const [key, site] of Object.entries(system.sites))
      if (site.occupiedBy === attack.id) {
        if (attack.startDay < day)
          addDamage(
            state,
            attack.regionId,
            key.split("/")[1],
            attackTiers[attack.tier].dailyDamage,
          );
        huntRequest(state, attack, key.split("/")[1]);
      }
    if (day === attack.startDay + 1)
      report(
        state,
        day,
        `${attack.id}-occupation`,
        `${siteName(attack.regionId, attack.path[0])} occupied by monsters`,
        "Residents cannot use the site. Local managers rely on reserves while activities are suspended.",
        attack.regionId,
        attack.id,
      );
    if (day < attack.nextSpreadDay) continue;
    let next = attack.stage + 1;
    while (
      next < attack.path.length &&
      system.sites[siteKey(attack.regionId, attack.path[next])]?.occupiedBy
    )
      next++;
    if (next >= attack.path.length) continue;
    attack.stage = next;
    attack.nextSpreadDay = day + 2;
    const siteId = attack.path[next];
    const condition = (system.sites[siteKey(attack.regionId, siteId)] ??=
      emptySite());
    condition.occupiedBy = attack.id;
    condition.clearedDay = null;
    addDamage(
      state,
      attack.regionId,
      siteId,
      attackTiers[attack.tier].initialDamage,
    );
    huntRequest(state, attack, siteId);
    report(
      state,
      day,
      `${attack.id}-spread-${next}`,
      `Attack spreads to ${siteName(attack.regionId, siteId)}`,
      attack.migrationId
        ? "The same migrating group expanded its occupation. Its numbers remain fixed; wider damage requires a stronger response."
        : "Reinforcements arrived and expanded the occupation. Team requirements and costs increased. Freed sites can still recover while safe.",
      attack.regionId,
      attack.id,
    );
  }
  for (const [key, site] of Object.entries(system.sites))
    if (
      !site.occupiedBy &&
      site.damage > 0 &&
      site.clearedDay !== null &&
      site.clearedDay < day
    ) {
      site.damage = Math.max(0, site.damage - 50);
      if (site.damage === 0) {
        const [region, siteId] = key.split("/");
        report(
          state,
          day,
          `recovery-${key}-${site.clearedDay}`,
          `${siteName(region, siteId)} recovered`,
          "Local managers completed structural repairs. This site is fully operational again.",
          region as AttackRegion,
        );
      }
    }
  for (const profile of attackProfiles) {
    const supply = system.supplies[profile.id];
    const demand = population(profile.id);
    const incoming =
      demand *
      siteCapacity(system.sites[siteKey(profile.id, profile.foodSite)]) *
      Math.max(0, 1 - forestPenalties(state, profile.id).food / 100);
    const available = supply.stock + incoming;
    const deficit = Math.max(0, demand - available);
    supply.stock = Math.max(0, available - demand);
    const previousShortage = supply.shortageDays;
    if (deficit > 0) {
      supply.shortageDays++;
      supply.foodScore = Math.max(
        0,
        supply.foodScore - Math.max(10, (25 * deficit) / demand),
      );
      report(
        state,
        day,
        `food-${profile.id}-${day}`,
        `${placeName(profile.id)} food shortage`,
        "Supplies and reserves do not meet residents’ needs. Assault response and food assistance are required. A prolonged shortage harms health and livelihoods.",
        profile.id,
        undefined,
        ["food", "health", "livelihood"],
      );
    } else {
      supply.shortageDays = Math.max(0, supply.shortageDays - 1);
      supply.foodScore = Math.min(
        locationById(profile.id)!.baseline!.food,
        supply.foodScore + 10,
      );
      if (previousShortage > 0)
        report(
          state,
          day,
          `food-recovery-${profile.id}-${day}`,
          `Food distribution in ${placeName(profile.id)} is sufficient again`,
          "Today’s food needs are met. Community conditions recover gradually; production still needs restoration.",
          profile.id,
          undefined,
          ["food", "health"],
        );
    }
  }
  state.community.grainDays = round(
    system.supplies.alderfall.stock / population("alderfall"),
  );
  for (const profile of attackProfiles) {
    const scores = localScores(state, profile.id)!;
    const target =
      Object.values(scores).reduce((sum, score) => sum + score, 0) / 5;
    const previous = state.world.prosperity[profile.id] ?? target;
    state.world.prosperity[profile.id] = round(
      previous + (target - previous) * 0.25,
    );
  }
  state.regionalThreat = Math.min(
    100,
    system.attacks
      .filter((attack) => attack.status === "active")
      .reduce((sum, attack) => sum + attackTiers[attack.tier].readiness / 3, 0),
  );
  return state;
}
