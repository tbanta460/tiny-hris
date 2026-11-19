import { initializeAcademyGraduation } from "./academyGraduation";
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
  state = initializeDungeon(state);
  state = initializeMemberSystems(state);
  state = initializeMonsterEvents(
    { ...state, world: state.world ?? initialWorld(state.day) },
    seed,
  );
  state = initializeEpidemics(state, seed);
  state = initializeForests(state, seed);
  state = initializeInstitutionRelations(state);
  state = initializeAcademyGraduation(state, seed);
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
    requests: state.requests.map((entry) => {
      const request = locateRequest(entry);
      const travel =
        state.simulationMode === "foundation" && request.status === "open"
          ? requestTravel(request, Object.keys(discovered))
          : null;
      return travel ? { ...request, duration: travel.durationDays } : request;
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
    title: `Peta diperluas · ${place.name}`,
    body: `Rute ke ${place.name} kini dikenal guild. ${place.description}`,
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
      title: "Bubarkan kawanan Ngengat Spora",
      kind: "hunt",
      rank: "I",
      location: "Hutan Mistwood",
      locationId: "mistwood",
      encounter: { monsterId: "spore-moth", count: 3 },
      issuer: "Pengumpul Herba Mistwood",
      description: "Kawanan ngengat menutup jalur pengumpulan moonleaf.",
      briefing:
        "Pengumpul herba menjumpai kawanan di jalan hutan. Mereka meminta tim yang mampu menghadapi kelompok monster. Tubuh ngengat akan mengkristal ketika dikalahkan.",
      reward: 260,
      duration: 1,
      cost: 30,
      recommended: 42,
      partySize: 1,
      traits: ["Pengamatan", "Pengetahuan arkanum"],
      postedDay: day,
      status: "open",
      threatReduction: 3,
    });
    reports.push({
      id: "mistwood-spore-sighting",
      day,
      title: "Ngengat Spora menutup jalan herba",
      body: "Pengumpul herba Mistwood menghentikan perjalanan setelah melihat kawanan di dekat jalur. Mereka meminta guild mengamankan jalan.",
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
          title: `Kondisi pulih · ${locationById(incident.locationId)?.name}`,
          body: `Tim menyelesaikan "${request.title}". Dampak ${incident.kind === "assault" ? "serangan" : incident.kind === "poison" ? "racun" : "penyakit"} dari kejadian ini telah ditangani.`,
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
          ? `Tangani bangkai ${monster.name}`
          : `Angkut kristal ${monster.name}`,
      kind: "gathering",
      rank: "I",
      location: locationById(request.locationId)?.name ?? request.location,
      issuer: "Petugas setempat",
      description:
        monster.remains === "corpse"
          ? "Bantu petugas menyingkirkan dan menguburkan sisa pertempuran."
          : "Kumpulkan kristal sisa pertempuran untuk dibawa ke guild.",
      briefing:
        monster.remains === "corpse"
          ? `${request.encounter.count} bangkai tertinggal. ${monster.aftermath.hazard ? `Petugas memperingatkan risiko penyakit jika dibiarkan ${monster.aftermath.hazard.delayDays} hari.` : "Warga meminta bantuan agar lokasi kembali bersih."}`
          : "Tubuh monster telah mengkristal. Petugas meminta tim mengangkut kristal dari lokasi.",
      reward: monster.remains === "corpse" ? 130 : 180,
      duration: 1,
      cost: 15,
      recommended: 25,
      partySize: 1,
      traits: ["Dukungan"],
      postedDay: day,
      status: "open",
      threatReduction: 0,
    });
    reports.push({
      id: remainsId,
      day,
      title:
        monster.remains === "corpse"
          ? "Bangkai tertinggal setelah pertempuran"
          : "Tubuh monster menjadi kristal",
      body: `${request.encounter.count} ${monster.remains === "corpse" ? "bangkai" : "kristal"} ${monster.name} ditemukan di ${request.location}. Petugas mengirim permintaan penanganan.`,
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
      monster.remains !== "corpse" ||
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
      title: "Petugas memperingatkan penyakit bangkai",
      body: `Bangkai ${monster.name} di ${place?.name} belum ditangani selama ${hazard.delayDays} hari. Petugas membatasi lokasi dan melaporkan keluhan kesehatan. Permintaan penanganan masih tersedia.`,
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
