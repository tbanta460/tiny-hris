import type { GuildRequest, GuildState } from "@/Types/guild";
import type {
  Epidemic,
  EpidemicAction,
  EpidemicSource,
} from "@/Types/epidemic";
import type { AttackRegion, AttackTier } from "@/Types/monsterAttack";
import {
  generateEpidemicSchedule,
  epidemicTier,
  waterIntake,
  waterSites,
} from "@/Data/epidemic";
import { profileFor } from "@/Data/monsterAttack";
import { monsterById } from "@/Data/monsters";
import { locationById } from "@/Data/world";

const round = (n: number) =>
  Math.round(Math.max(0, Math.min(100, n)) * 10) / 10;
const placeName = (region: string) => locationById(region)!.name;
const siteName = (region: string, site: string) =>
  locationById(region)!.sites.find((item) => item.id === site)?.name ??
  placeName(region);

function report(
  state: GuildState,
  id: string,
  day: number,
  title: string,
  body: string,
  region: AttackRegion,
  eventId?: string,
) {
  if (state.reports.some((entry) => entry.id === id)) return;
  state.reports.unshift({
    id,
    day,
    title,
    body,
    type: "health",
    unread: true,
    areas: ["health", "food", "livelihood"],
    locationIds: [region],
    ...(eventId ? { eventId } : {}),
  });
}

export function initializeEpidemics(
  state: GuildState,
  seed: number,
): GuildState {
  if (!state.eventSystem || state.epidemics) return state;
  const next = {
    ...state,
    epidemics: {
      version: 1 as const,
      seed,
      serial: 0,
      lastDay: state.day,
      generatedSeasons: [],
      schedule: [],
      outbreaks: [],
    },
  };
  generateEpidemicSchedule(
    next.epidemics,
    state.day,
    state.eventSystem.guildXp,
    state.day + 1,
  );
  return next;
}

function request(
  state: GuildState,
  outbreak: Epidemic,
  action: Exclude<EpidemicAction, "cleanup">,
  day: number,
) {
  const existing = state.requests.find(
    (item) =>
      item.epidemicId === outbreak.id &&
      item.epidemicAction === action &&
      ["open", "active"].includes(item.status),
  );
  if (existing) {
    if (existing.status === "open") existing.eventPriority = outbreak.tier;
    return;
  }
  const names = {
    investigate: [
      "Selidiki sumber penyakit",
      "Periksa sumber air dan telusuri keluhan warga bersama petugas kesehatan.",
    ],
    purify: [
      "Bersihkan sumber air",
      "Bantu petugas mengamankan sumber pencemaran dan membersihkan air yang digunakan warga.",
    ],
    water: [
      "Kawal kiriman air bersih",
      "Kawal pasokan air alternatif untuk mengurangi paparan selama sumber air dipulihkan.",
    ],
    care: [
      "Cari bahan penawar",
      "Kumpulkan bahan obat untuk perawatan warga di bawah arahan Balai Whitehaven.",
    ],
  }[action];
  state.requests.push({
    id: `${outbreak.id}-${action}-${++state.epidemics!.serial}`,
    epidemicId: outbreak.id,
    epidemicAction: action,
    eventId: outbreak.id,
    title: `${names[0]} ${placeName(outbreak.regionId)}`,
    description: names[1],
    briefing: `${names[1]} ${action === "purify" ? "Bangkai yang belum ditangani tetap dapat mencemari air kembali. Pembersihan air tidak menyembuhkan warga yang sudah sakit." : action === "water" ? "Kiriman melindungi warga selama empat hari sejak tiba. Sumber penyakit tetap perlu ditangani." : action === "care" ? "Bahan obat mendukung lima hari perawatan. Penyembuh menangani pasien; guild membantu memenuhi kebutuhan mereka." : "Temuan tim akan membuka permintaan penanganan sumber yang tepat."}`,
    kind:
      action === "water"
        ? "escort"
        : action === "investigate"
          ? "exploration"
          : "gathering",
    rank: outbreak.tier === "high" ? "II" : "I",
    location: placeName(outbreak.regionId),
    locationId: outbreak.regionId,
    siteId: waterIntake[outbreak.regionId],
    issuer: "Balai Penyembuhan Whitehaven",
    reward: action === "investigate" ? 100 : 160,
    cost: 25,
    recommended:
      action === "investigate"
        ? 25
        : { low: 32, medium: 42, high: 52 }[outbreak.tier],
    partySize: 1,
    duration: 3,
    workDays: action === "investigate" ? 0 : 1,
    traits: [action === "investigate" ? "Pengamatan" : "Dukungan"],
    postedDay: day,
    status: "open",
    threatReduction: 0,
    eventPriority: outbreak.tier,
    guildXpReward: 15,
  });
}

function refreshRequests(state: GuildState, outbreak: Epidemic, day: number) {
  if (outbreak.status === "resolved") return;
  if (!outbreak.identified) request(state, outbreak, "investigate", day);
  if (
    outbreak.identified &&
    (outbreak.contamination > 0 ||
      outbreak.sources.some((source) => !source.contained))
  )
    request(state, outbreak, "purify", day);
  if (outbreak.contamination > 0 && outbreak.waterUntil < day + 2)
    request(state, outbreak, "water", day);
  if (outbreak.illness > 0 && outbreak.careUntil < day + 2)
    request(state, outbreak, "care", day);
}

function addSource(
  state: GuildState,
  regionId: AttackRegion,
  tier: AttackTier,
  source: EpidemicSource,
  day: number,
  identified: boolean,
) {
  const system = state.epidemics!;
  let outbreak = system.outbreaks.find(
    (item) => item.regionId === regionId && item.status !== "resolved",
  );
  if (!outbreak) {
    outbreak = {
      id: `epidemic-${++system.serial}`,
      regionId,
      transmission: "water",
      tier,
      startDay: day,
      status: "active",
      identified,
      contamination: { low: 30, medium: 45, high: 60 }[tier],
      illness: { low: 3, medium: 25, high: 50 }[tier],
      waterUntil: 0,
      careUntil: 0,
      sources: [],
    };
    system.outbreaks.push(outbreak);
  }
  if (outbreak.sources.some((item) => item.id === source.id)) return outbreak;
  outbreak.sources.push(source);
  if (source.remainsId) {
    const cleanup = state.requests.find(
      (item) =>
        item.remainsId === source.remainsId &&
        ["open", "active"].includes(item.status),
    );
    if (cleanup) {
      cleanup.epidemicId = outbreak.id;
      cleanup.eventId = outbreak.id;
    }
  }
  outbreak.identified ||= identified;
  outbreak.status = "active";
  report(
    state,
    `${outbreak.id}-source-${source.id}`,
    day,
    `Penyakit dilaporkan di ${placeName(regionId)}`,
    source.kind === "remains"
      ? `Bangkai di ${siteName(regionId, source.siteId)} mencemari aliran yang digunakan warga. Pembersihan, air alternatif, dan perawatan diperlukan.`
      : "Petugas menerima laporan warga sakit setelah menggunakan sumber air setempat. Penyebab pastinya perlu diselidiki; bantuan air dan obat sudah dapat dikirim.",
    regionId,
    outbreak.id,
  );
  refreshRequests(state, outbreak, day);
  return outbreak;
}

export function triggerEpidemic(
  state: GuildState,
  region: AttackRegion,
  tier: AttackTier,
  forced = false,
) {
  if (!state.epidemics || !profileFor(region))
    return "Sistem wabah atau wilayah belum tersedia.";
  if (
    !forced &&
    state.epidemics.outbreaks.some(
      (item) =>
        item.regionId === region &&
        (item.status !== "resolved" || state.day - item.startDay < 10),
    )
  )
    return "Wilayah masih menangani wabah atau berada dalam jeda 10 hari.";
  const id = `water-source-${++state.epidemics.serial}`;
  addSource(
    state,
    region,
    tier,
    { id, kind: "environment", siteId: waterIntake[region], contained: false },
    state.day,
    false,
  );
  return null;
}

export function registerBattleRemains(
  state: GuildState,
  battle: Pick<GuildRequest, "id" | "encounter" | "locationId" | "siteId">,
  day: number,
) {
  if (
    !state.epidemics ||
    !battle.encounter ||
    !battle.locationId ||
    !profileFor(battle.locationId)
  )
    return;
  const monster = monsterById(battle.encounter.monsterId);
  const id = `remains-${battle.id}`;
  if (!monster || state.world.remains.some((item) => item.id === id)) return;
  const region = battle.locationId as AttackRegion;
  const siteId = battle.siteId ?? "";
  // Only bodies at a water-connected site participate in this first outbreak chain.
  const risk =
    monster.remains === "corpse" && waterSites[region].includes(siteId);
  const delay = monster.aftermath.hazard?.delayDays ?? 3;
  state.world.remains.push({
    id,
    monsterId: monster.id,
    count: battle.encounter.count,
    locationId: region,
    siteId,
    day,
    ...(risk ? { waterRiskDay: day + delay } : {}),
  });
  state.requests.push({
    id: `cleanup-${battle.id}`,
    remainsId: id,
    epidemicAction: "cleanup",
    title:
      monster.remains === "corpse"
        ? `Tangani bangkai di ${siteName(region, siteId)}`
        : `Angkut kristal di ${siteName(region, siteId)}`,
    kind: "gathering",
    rank: "I",
    location: `${siteName(region, siteId)}, ${placeName(region)}`,
    locationId: region,
    siteId,
    issuer: "Petugas setempat",
    description: monster.aftermath.cleanup,
    briefing: `${battle.encounter.count} ${monster.remains === "corpse" ? "bangkai" : "kristal"} ${monster.name} tertinggal. ${risk ? `Petugas memperingatkan pencemaran air jika bangkai tidak ditangani dalam ${delay} hari.` : "Bantu petugas mengamankan dan membersihkan lokasi."}`,
    reward: 100,
    cost: 15,
    recommended: 20,
    partySize: 1,
    duration: 2,
    workDays: 0,
    traits: ["Dukungan"],
    postedDay: day,
    status: "open",
    threatReduction: 0,
    eventPriority: risk ? "medium" : "low",
    guildXpReward: 10,
  });
  report(
    state,
    id,
    day,
    monster.remains === "corpse"
      ? "Bangkai tertinggal setelah pertempuran"
      : "Kristal sisa pertempuran",
    `${monster.name} meninggalkan sisa pertempuran di ${siteName(region, siteId)}. Permintaan penanganan telah diterima.${risk ? " Jika diabaikan, bangkai dapat mencemari air warga." : ""}`,
    region,
  );
}

export function resolveEpidemicObjective(
  state: GuildState,
  job: GuildRequest,
  day: number,
): string | null {
  if (job.epidemicAction === "cleanup") {
    const remains = state.world.remains.find(
      (item) => item.id === job.remainsId,
    );
    if (!remains || remains.handledDay !== undefined)
      return "Sisa pertempuran sudah ditangani.";
    remains.handledDay = day;
    for (const outbreak of state.epidemics!.outbreaks)
      for (const source of outbreak.sources)
        if (source.remainsId === remains.id) source.contained = true;
  } else {
    const outbreak = state.epidemics?.outbreaks.find(
      (item) => item.id === job.epidemicId,
    );
    if (!outbreak || outbreak.status === "resolved")
      return "Wabah ini telah berakhir.";
    switch (job.epidemicAction) {
      case "investigate":
        outbreak.identified = true;
        break;
      case "purify":
        if (!outbreak.identified) return "Sumber penyakit belum diketahui.";
        for (const source of outbreak.sources)
          if (source.kind === "environment") source.contained = true;
        outbreak.contamination = 0;
        break;
      case "water":
        outbreak.waterUntil = Math.max(day - 1, outbreak.waterUntil) + 4;
        break;
      case "care":
        outbreak.careUntil = Math.max(day - 1, outbreak.careUntil) + 5;
        break;
      default:
        return "Penanganan tidak dikenali.";
    }
    refreshRequests(state, outbreak, day);
  }
  report(
    state,
    `${job.id}-handled`,
    day,
    `${job.title} — tujuan selesai`,
    job.epidemicAction === "cleanup"
      ? "Sisa pertempuran telah ditangani. Pencemaran yang sudah terjadi dan warga yang sakit masih memerlukan bantuan."
      : job.epidemicAction === "purify"
        ? "Petugas membersihkan air. Sumber bangkai yang belum ditangani dapat mencemarinya kembali; warga yang sakit tetap membutuhkan perawatan."
        : job.epidemicAction === "water"
          ? "Air bersih tiba dan mengurangi paparan selama empat hari. Sumber pencemaran tetap harus ditangani."
          : job.epidemicAction === "care"
            ? "Bahan obat tiba. Balai penyembuhan mulai merawat warga selama lima hari; pemulihan berlangsung bertahap."
            : "Penyelidikan menemukan sumber penyakit. Permintaan pembersihan kini tersedia.",
    job.locationId as AttackRegion,
    job.epidemicId,
  );
  return null;
}

export function adminResolveEpidemic(state: GuildState, id: string) {
  const outbreak = state.epidemics?.outbreaks.find(
    (item) => item.id === id && item.status !== "resolved",
  );
  if (!outbreak) return "Wabah aktif tidak ditemukan.";
  outbreak.status = "resolved";
  outbreak.resolvedDay = state.day;
  outbreak.contamination = 0;
  outbreak.illness = 0;
  for (const source of outbreak.sources) {
    source.contained = true;
    const remains = state.world.remains.find(
      (item) => item.id === source.remainsId,
    );
    if (remains) remains.handledDay = state.day;
  }
  for (const job of state.requests)
    if (job.epidemicId === id && ["open", "active"].includes(job.status))
      job.status = "expired";
  for (const entry of state.epidemics!.schedule)
    if (entry.epidemicId === id) entry.status = "done";
  return null;
}

export function advanceEpidemicWorld(
  state: GuildState,
  completed: ReadonlySet<string>,
) {
  const system = state.epidemics;
  if (!system || system.lastDay >= state.day) return state;
  const day = state.day;
  system.lastDay = day;
  generateEpidemicSchedule(system, day, state.eventSystem!.guildXp);
  for (const job of state.requests)
    if (completed.has(job.id) && !job.eventAction)
      registerBattleRemains(state, job, day);
  if (state.eventSystem!.schedulingEnabled)
    for (const entry of system.schedule) {
      if (entry.status !== "scheduled" || entry.plannedDay > day) continue;
      if (day > entry.windowEnd) {
        entry.status = "skipped";
        entry.reason = "Rentang berakhir sebelum wilayah siap.";
        continue;
      }
      const reason = triggerEpidemic(state, entry.regionId, entry.tier);
      if (reason) {
        entry.reason = reason;
        continue;
      }
      entry.status = "active";
      delete entry.reason;
      entry.epidemicId = system.outbreaks.find(
        (item) =>
          item.regionId === entry.regionId && item.status !== "resolved",
      )!.id;
    }
  for (const remains of state.world.remains) {
    if (
      remains.handledDay === undefined &&
      remains.waterRiskDay !== undefined
    ) {
      const cleanup = state.requests.find(
        (item) => item.remainsId === remains.id && item.status === "open",
      );
      if (cleanup)
        cleanup.eventPriority =
          day >= remains.waterRiskDay - 1 ? "high" : "medium";
    }
    if (
      remains.handledDay !== undefined ||
      remains.waterRiskDay === undefined ||
      remains.waterRiskDay > day ||
      !profileFor(remains.locationId) ||
      monsterById(remains.monsterId)?.remains !== "corpse"
    )
      continue;
    if (
      system.outbreaks.some((item) =>
        item.sources.some((source) => source.remainsId === remains.id),
      )
    )
      continue;
    addSource(
      state,
      remains.locationId as AttackRegion,
      "low",
      {
        id: remains.id,
        kind: "remains",
        siteId: remains.siteId!,
        remainsId: remains.id,
        contained: false,
      },
      day,
      true,
    );
  }
  for (const outbreak of system.outbreaks) {
    if (outbreak.status === "resolved") continue;
    for (const source of outbreak.sources)
      if (source.remainsId)
        source.contained =
          state.world.remains.find((item) => item.id === source.remainsId)
            ?.handledDay !== undefined;
    const leaking = outbreak.sources.some((source) => !source.contained);
    const before = outbreak.status;
    const beforeTier = outbreak.tier;
    outbreak.contamination = round(outbreak.contamination + (leaking ? 6 : -4));
    const exposure =
      outbreak.waterUntil >= day ? 0 : outbreak.contamination * 0.12;
    outbreak.illness = round(
      outbreak.illness + exposure - (outbreak.careUntil >= day ? 8 : 2),
    );
    outbreak.tier = epidemicTier(outbreak.illness);
    outbreak.status =
      !leaking && outbreak.contamination === 0 ? "recovering" : "active";
    if (outbreak.status === "recovering" && outbreak.illness === 0) {
      outbreak.status = "resolved";
      outbreak.resolvedDay = day;
      for (const entry of system.schedule)
        if (entry.epidemicId === outbreak.id) entry.status = "done";
      for (const job of state.requests)
        if (job.epidemicId === outbreak.id && job.status === "open")
          job.status = "expired";
      const events = state.eventSystem!.rewardedEvents;
      if (!events.includes(outbreak.id)) {
        events.push(outbreak.id);
        state.eventSystem!.guildXp += 40;
      }
      report(
        state,
        `${outbreak.id}-resolved`,
        day,
        `Wabah ${placeName(outbreak.regionId)} berakhir`,
        "Sumber pencemaran sudah terkendali dan warga telah pulih. Kegiatan masyarakat dapat kembali berjalan.",
        outbreak.regionId,
        outbreak.id,
      );
    } else {
      refreshRequests(state, outbreak, day);
      if (before !== outbreak.status || beforeTier !== outbreak.tier)
        report(
          state,
          `${outbreak.id}-${day}-progress`,
          day,
          `Kabar wabah ${placeName(outbreak.regionId)}`,
          outbreak.status === "recovering"
            ? "Sumber air kembali aman. Warga yang sakit masih dalam masa pemulihan."
            : "Keluhan warga meningkat atau kondisi penanganan berubah. Balai penyembuhan memperbarui prioritas permintaan.",
          outbreak.regionId,
          outbreak.id,
        );
    }
  }
  return state;
}
