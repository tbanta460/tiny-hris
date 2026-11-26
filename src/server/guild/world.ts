import { balanceOpenRequest } from "@/Data/questBalance";
import { guildNameForDisplay } from "@/Data/branding";
import { refreshTierRequests } from "@/Data/boardTiers";
import { initialGovernment, governmentLocked } from "@/Data/government";
import { initializeAcademyGraduation } from "./academyGraduation";
import { initializeSkills } from "./skills";
import { initializeDungeon } from "./dungeon";
import { initializeForests } from "./forests";
import { initializeInstitutionRelations } from "./institutions";
import { initializeMemberSystems } from "./memberSystems";
import { initializeEpidemics } from "./epidemic";
import {
  initialWorld,
  localScores,
  locationById,
  worldLocations,
} from "@/Data/world";
import { initializeMonsterEvents } from "./monsterAttack";
import { requestTravel } from "@/Data/travel";
import { monsterById } from "@/Data/monsters";
import { englishPayload } from "@/server/localization/english";
import type {
  GuildReport,
  GuildRequest,
  GuildState,
  WorldState,
} from "@/Types/guild";

const knownLocations: Record<string, string> = {
  mine: "emberfall",
  caravan: "west-road",
  herbs: "mistwood",
  dungeon: "silverdeep",
  "story-1": "northwatch",
  "story-2": "eldergrove",
  "alderfall-fields": "alderfall",
  "alderfall-replant": "alderfall",
  "alderfall-relief": "alderfall",
  "willowmere-bridge": "bridge",
  "west-gate": "aurelia",
  "west-river": "river",
  "west-outbreak": "willowmere",
  "west-river-outbreak": "willowmere",
};
const encounters: Record<string, NonNullable<GuildRequest["encounter"]>> = {
  mine: { monsterId: "stone-boar", count: 2 },
  "alderfall-fields": { monsterId: "stone-boar", count: 3 },
  "west-gate": { monsterId: "stone-boar", count: 4 },
};

export function locateRequest(request: GuildRequest): GuildRequest {
  return {
    ...request,
    locationId:
      request.locationId ??
      knownLocations[request.id] ??
      (request.id.startsWith("patrol-") ? "willowmere" : undefined),
    encounter: request.encounter ?? encounters[request.id],
  };
}

export function normalizeWorld(state: GuildState, seed = 1): GuildState {
  state = englishPayload(state);
  state = initializeDungeon(state);
  state = initializeMemberSystems(state);
  state = initializeMonsterEvents(
    { ...state, world: state.world ?? initialWorld(state.day) },
    seed,
  );
  state = initializeEpidemics(state, seed);
  state = initializeForests(state, seed);
  if (!governmentLocked(state.government)) {
    state = initializeInstitutionRelations(state);
    state = initializeAcademyGraduation(state, seed);
  }
  state = initializeSkills(state, seed);
  const world = state.world ?? initialWorld(state.day);
  const discovered = {
    ...initialWorld(state.day).discovered,
    ...world.discovered,
  };
  if (state.storyStarted["story-1"] !== undefined)
    discovered.northwatch ??= state.day;
  if (
    state.requests.some(
      (request) => request.id === "story-1" && request.status === "completed",
    )
  ) {
    discovered.eldergrove ??= state.day;
  }
  return {
    ...state,
    government: state.government ?? initialGovernment(state.day),
    guildName: guildNameForDisplay(state.guildName),
    world: {
      ...world,
      discovered,
      prosperity: world.prosperity ?? initialWorld(state.day).prosperity,
    },
    stories:
      state.stories ??
      (state.storyStarted["story-1"] !== undefined
        ? {
            main: {
              chapter: state.requests.some(
                (request) =>
                  request.id === "story-1" && request.status === "completed",
              )
                ? 3
                : 0,
              startedDay: state.storyStarted["story-1"],
              complete: state.requests.some(
                (request) =>
                  request.id === "story-1" && request.status === "completed",
              ),
            },
          }
        : {}),
    requests: (state.simulationMode === "foundation" &&
    !governmentLocked(state.government)
      ? refreshTierRequests({ ...state, world: { ...world, discovered } })
      : state.requests
    ).map((entry) => {
      const request = locateRequest(entry);
      const travel =
        state.simulationMode === "foundation" && request.status === "open"
          ? requestTravel(request, Object.keys(discovered))
          : null;
      const located = travel
        ? { ...request, duration: travel.durationDays }
        : request;
      return state.simulationMode === "foundation" &&
        !governmentLocked(state.government)
        ? balanceOpenRequest(located)
        : located;
    }),
  };
}

export function discover(
  world: WorldState,
  id: string,
  day: number,
  reports: GuildReport[],
) {
  if (world.discovered[id] !== undefined) return;
  const place = locationById(id);
  if (!place) return;
  world.discovered[id] = day;
  reports.push({
    id: `discovery-${id}`,
    day,
    title: `Map expanded · ${place.name}`,
    body: `Route to ${place.name} is now known to the guild. ${place.description}`,
    type: "world",
    unread: true,
    locationIds: [id],
  });
}

export function handleWorldDay(
  state: GuildState,
  day: number,
  completed: ReadonlySet<string>,
  requests: GuildRequest[],
) {
  const world = structuredClone(state.world);
  const reports: GuildReport[] = [];
  const added: GuildRequest[] = [];
  if (
    state.simulationMode !== "foundation" &&
    day === 19 &&
    !requests.some((request) => request.id === "mistwood-spores")
  ) {
    added.push({
      id: "mistwood-spores",
      title: "Disperse the Mireveil Moth colony",
      kind: "hunt",
      rank: "I",
      location: "Mistwood Forest",
      locationId: "mistwood",
      encounter: { monsterId: "spore-moth", count: 3 },
      issuer: "Mistwood Herb Gatherers",
      description: "A moth colony blocks the moonleaf gathering trail.",
      briefing:
        "Gatherers found a Mireveil Moth colony on the forest road. They request a team able to handle flying groups. The moths leave spore-bearing corpses that require cleanup.",
      reward: 260,
      duration: 1,
      cost: 30,
      recommended: 42,
      partySize: 1,
      traits: ["Observation", "Arcane knowledge"],
      postedDay: day,
      status: "open",
      threatReduction: 3,
    });
    reports.push({
      id: "mistwood-spore-sighting",
      day,
      title: "Mireveil Moths block the herb trail",
      body: "Mistwood gatherers stopped traveling after spotting a colony near the trail. They ask the guild to secure the route.",
      type: "world",
      unread: true,
      areas: ["access"],
      locationIds: ["mistwood"],
    });
  }
  for (const request of requests) {
    if (!completed.has(request.id)) continue;
    for (const incident of world.incidents) {
      if (
        request.resolveIncidentIds?.includes(incident.id) &&
        incident.resolvedDay === undefined
      ) {
        incident.resolvedDay = day;
        reports.push({
          id: `resolved-${incident.id}`,
          day,
          title: `Conditions restored · ${locationById(incident.locationId)?.name}`,
          body: `The team completed "${request.title}". The impact of ${incident.kind === "assault" ? "assault" : incident.kind === "poison" ? "poison" : "disease"} from this incident has been addressed.`,
          type: "world",
          unread: true,
          locationIds: [incident.locationId],
        });
      }
    }
    if (request.remainsId) {
      const remains = world.remains.find(
        (entry) => entry.id === request.remainsId,
      );
      if (remains) {
        remains.handledDay = day;
        for (const incident of world.incidents) {
          if (incident.source === remains.id) incident.resolvedDay = day;
        }
      }
    }
    if (!request.encounter || !request.locationId) continue;
    const monster = monsterById(request.encounter.monsterId);
    const remainsId = `remains-${request.id}`;
    if (!monster || world.remains.some((entry) => entry.id === remainsId))
      continue;
    world.remains.push({
      id: remainsId,
      remainsType: monster.remains,
      monsterId: monster.id,
      count: request.encounter.count,
      locationId: request.locationId,
      day,
    });
    added.push({
      id: `cleanup-${request.id}`,
      locationId: request.locationId,
      remainsId,
      title:
        monster.remains === "corpse"
          ? `Clean up ${monster.name}`
          : `Collect crystals from ${monster.name}`,
      kind: "gathering",
      rank: "I",
      location: locationById(request.locationId)?.name ?? request.location,
      issuer: "Local officials",
      description:
        monster.remains === "corpse"
          ? "Help officials remove and bury battle remains."
          : "Collect battle crystals and bring them to the guild.",
      briefing:
        monster.remains === "corpse"
          ? `${request.encounter.count} corpses remain. ${monster.aftermath.hazard ? `Officials warn of disease if remains are left for ${monster.aftermath.hazard.delayDays} days.` : "Residents request help clearing the site."}`
          : "The monster bodies crystallized. Officials request help transporting the crystals.",
      reward: monster.remains === "corpse" ? 130 : 180,
      duration: 1,
      cost: 15,
      recommended: 25,
      partySize: 1,
      traits: ["Support"],
      postedDay: day,
      status: "open",
      threatReduction: 0,
    });
    reports.push({
      id: remainsId,
      day,
      title:
        monster.remains === "corpse"
          ? "Corpses left after battle"
          : "Monster bodies crystallized",
      body: `${request.encounter.count} ${monster.name} ${monster.remains === "corpse" ? "corpses" : "crystals"} were found at ${request.location}. Officials submitted a cleanup request.`,
      type: "world",
      unread: true,
      locationIds: [request.locationId],
    });
  }
  for (const remains of world.remains) {
    const monster = monsterById(remains.monsterId);
    const hazard = monster?.aftermath.hazard;
    const incidentId = `rot-${remains.id}`;
    if (
      remains.handledDay !== undefined ||
      !monster ||
      !hazard ||
      (remains.remainsType ?? monster.remains) !== "corpse" ||
      day < remains.day + hazard.delayDays ||
      world.incidents.some((entry) => entry.id === incidentId)
    )
      continue;
    const place = locationById(remains.locationId);
    const settlement = place?.baseline
      ? place.id
      : (place?.connects?.find((id) => locationById(id)?.baseline) ??
        "aurelia");
    world.incidents.push({
      id: incidentId,
      locationId: settlement,
      source: remains.id,
      kind: hazard.kind,
      severity: hazard.severity,
      openedDay: day,
    });
    reports.push({
      id: incidentId,
      day,
      title: "Officials warn of disease from remains",
      body: `Corpses of ${monster.name} at ${place?.name} have been unattended for ${hazard.delayDays} days. Officials restricted the site and reported health complaints. The cleanup request remains available.`,
      areas: ["health"],
      locationIds: [settlement, remains.locationId],
      type: "world",
      unread: true,
    });
  }
  for (const place of worldLocations) {
    if (!place.baseline || world.discovered[place.id] === undefined) continue;
    const scores = localScores({ ...state, world }, place.id)!;
    const target =
      (scores.food + scores.health + scores.access + scores.livelihood) / 4;
    const previous = world.prosperity[place.id] ?? target;
    world.prosperity[place.id] =
      Math.round((previous + (target - previous) * 0.15) * 10) / 10;
  }
  return { world, requests: added, reports };
}
