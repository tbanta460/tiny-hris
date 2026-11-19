import type { Expedition, GuildEquipment, GuildState } from "@/Types/guild";
import type { DungeonRun } from "@/Types/dungeon";
import type { MissionStance } from "@/Types/mission";
import {
  assessDungeonEncounter,
  dungeonCost,
  dungeonDropChances,
  dungeonFloor,
  dungeonJourney,
  dungeonRequest,
  highestDungeonFloor,
} from "@/Data/dungeon";
import { makeEquipment } from "@/Data/equipment";
import { canDeploy } from "@/Data/guildPrototype";
import { addCertification, addLevelExperience } from "@/Data/memberProgression";
import { seedFromString, seededRandom } from "@/Data/monsterAttack";
import { missionPlan } from "@/Data/mission";
import { resolveMissionOutcome } from "./mission";
import { settleMemberRewards } from "./memberEquipment";

export function initializeDungeon(state: GuildState): GuildState {
  return {
    ...state,
    dungeon: state.dungeon ?? {
      version: 1,
      serial: 0,
      clearedFloors: {},
      runs: [],
    },
  };
}
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function enterDungeon(
  state: GuildState,
  floor: number,
  ids: string[],
  stance: MissionStance,
): string | null {
  if (!Number.isInteger(floor) || !dungeonFloor(floor))
    return "Lantai dungeon tidak ditemukan.";
  if (!["safe", "balanced", "determined"].includes(stance))
    return "Sikap ekspedisi tidak valid.";
  if (floor > highestDungeonFloor(state))
    return "Kalahkan bos lantai sebelumnya untuk membuka lantai ini.";
  if (state.dungeon?.runs.some((run) => run.phase !== "completed"))
    return "Tunggu tim Silverdeep kembali sebelum mengirim ekspedisi berikutnya.";
  if (!ids.length || ids.length > 4 || new Set(ids).size !== ids.length)
    return "Pilih 1–4 anggota yang berbeda.";
  const members = ids.map((id) =>
    state.members.find((member) => member.id === id),
  );
  if (members.some((member) => !member || !canDeploy(member)))
    return "Sebagian anggota belum siap bertugas.";
  const journey = dungeonJourney(state);
  if (!journey) return "Jalur menuju Silverdeep belum terbuka.";
  const cost = dungeonCost(floor);
  if (state.gold < cost) return "Dana guild belum mencukupi biaya persiapan.";
  state.dungeon ??= { version: 1, serial: 0, clearedFloors: {}, runs: [] };
  const returnDay = state.day + journey.roundTripDays + 2;
  const run: DungeonRun = {
    id: `silverdeep-run-${++state.dungeon.serial}`,
    floor,
    memberIds: ids,
    stance,
    departedDay: state.day,
    nextActionDay: state.day + journey.oneWayDays + 1,
    returnDay,
    returnTravelDays: journey.oneWayDays,
    phase: "inhabitants",
    pendingDrops: [],
    coins: 0,
    encountersWon: 0,
    log: [{ day: state.day, text: `Tim berangkat menuju lantai ${floor}.` }],
  };
  // Keep active runs and a short history. Serial and boss records never reset.
  state.dungeon.runs = [...state.dungeon.runs.slice(-19), run];
  state.gold -= cost;
  for (const member of members) {
    member!.status = "expedition";
    member!.activity = `Silverdeep · Lantai ${floor}`;
    member!.availableDay = returnDay;
    member!.idleDays = 0;
  }
  return null;
}

function report(
  state: GuildState,
  run: DungeonRun,
  day: number,
  key: string,
  title: string,
  body: string,
  gold?: number,
) {
  state.reports.unshift({
    id: `${run.id}-${key}`,
    day,
    title,
    body,
    type: "expedition",
    unread: true,
    memberIds: run.memberIds,
    locationIds: ["silverdeep"],
    ...(gold !== undefined ? { gold } : {}),
  });
}

function rollDrop(
  state: GuildState,
  run: DungeonRun,
  boss: boolean,
): GuildEquipment {
  const rng = seededRandom(
    (state.eventSystem?.seed ?? 1) ^
      seedFromString(`${run.id}-${boss ? "boss" : "inhabitants"}-loot`),
  );
  const chances = dungeonDropChances(run.floor, boss);
  const roll = rng() * 100;
  const rarity =
    roll < chances.Langka
      ? "Langka"
      : roll < chances.Langka + chances.Unggul
        ? "Unggul"
        : "Umum";
  const survivors = state.members.filter(
    (member) => run.memberIds.includes(member.id) && member.status !== "dead",
  );
  const recipient = survivors[Math.floor(rng() * survivors.length)];
  const weapon = {
    Warrior: "sword",
    Archer: "bow",
    Mage: "staff",
    Priest: "prayer",
  }[recipient.job];
  const base = rng() < 0.6 ? weapon : rng() < 0.5 ? "armor" : "shield";
  const item = makeEquipment(base, `${run.id}-drop-${run.pendingDrops.length}`);
  const bonus =
    { Umum: 3, Unggul: 7, Langka: 13 }[rarity] + Math.floor(run.floor / 2);
  const stat =
    base === "shield" || base === "armor"
      ? "defense"
      : recipient.job === "Priest" || recipient.job === "Mage"
        ? "magic"
        : "attack";
  item.name = `${{ Umum: "Relik", Unggul: "Relik Berukir", Langka: "Relik Bintang" }[rarity]} Silverdeep · ${item.name}`;
  item.rarity = rarity;
  item.price = bonus * 18;
  item.combat = {
    ...item.combat,
    stats: { ...item.combat?.stats, [stat]: bonus },
  };
  return item;
}

function beginReturn(
  state: GuildState,
  run: DungeonRun,
  day: number,
  outcome: "cleared" | "retreated",
) {
  const alive = state.members.filter(
    (member) => run.memberIds.includes(member.id) && member.status !== "dead",
  );
  run.outcome = alive.length ? outcome : "fallen";
  run.phase = alive.length ? "returning" : "completed";
  run.returnDay = day + run.returnTravelDays;
  run.nextActionDay = run.returnDay;
  if (!alive.length) {
    run.pendingDrops = [];
    run.coins = 0;
    run.settledDay = day;
  }
  for (const member of alive) {
    member.availableDay = run.returnDay;
    member.activity = `Pulang dari Silverdeep · Lantai ${run.floor}`;
  }
}

function settleReturn(state: GuildState, run: DungeonRun, day: number) {
  if (run.settledDay !== undefined) return;
  const survivors = state.members.filter(
    (member) => run.memberIds.includes(member.id) && member.status !== "dead",
  );
  const expedition: Expedition = {
    id: run.id,
    requestId: run.id,
    memberIds: run.memberIds,
    departedDay: run.departedDay,
    returnDay: run.returnDay,
    readiness: 1,
    status: "completed",
  };
  const income = settleMemberRewards(
    state,
    expedition,
    dungeonRequest(run.floor, "boss"),
    survivors.length ? run.coins : 0,
    false,
  );
  state.gold += income.guildIncome;
  if (survivors.length && run.pendingDrops.length) {
    const id = `loot-${run.id}`;
    if (!state.loot?.some((batch) => batch.id === id)) {
      const items = run.pendingDrops.map((item) => ({ ...item, lootId: id }));
      state.equipment.push(...items);
      (state.loot ??= []).push({
        id,
        expeditionId: run.id,
        title: `Silverdeep · Lantai ${run.floor}`,
        memberIds: survivors.map((member) => member.id),
        itemIds: items.map((item) => item.id),
      });
    }
  }
  state.members = state.members.map((member) => {
    if (!survivors.some((survivor) => survivor.id === member.id)) return member;
    const experienced = addLevelExperience(
      addCertification(
        member,
        run.encountersWon ? 6 * run.encountersWon + run.floor : 0,
      ),
      run.encountersWon * (15 + run.floor * 3),
    );
    return {
      ...experienced,
      status: member.injury ? "rest" : "ready",
      availableDay: undefined,
      activity: member.injury
        ? "Kembali · membutuhkan perawatan"
        : "Kembali dari Silverdeep",
      mood: clamp(member.mood + (run.outcome === "cleared" ? 4 : -4)),
      idleDays: 0,
    };
  });
  report(
    state,
    run,
    day,
    "returned",
    `Tim Silverdeep kembali · Lantai ${run.floor}`,
    `${run.outcome === "cleared" ? "Bos berhasil dikalahkan." : "Tim mengakhiri eksplorasi sebelum bos dikalahkan."} ${run.pendingDrops.length} perlengkapan dibawa pulang dan menunggu pembagian. ${income.guildIncome} G masuk kas guild; ${income.personalIncome} G dibagikan kepada anggota.`,
    income.guildIncome,
  );
  run.log.push({
    day,
    text: `Tim kembali dengan ${run.pendingDrops.length} perlengkapan.`,
  });
  run.pendingDrops = [];
  run.phase = "completed";
  run.settledDay = day;
}

export function advanceDungeonDay(
  previous: GuildState,
  day: number,
): GuildState {
  const state = structuredClone(initializeDungeon(previous));
  for (const run of state.dungeon!.runs) {
    if (run.phase === "completed" || run.nextActionDay > day) continue;
    if (run.phase === "returning") {
      settleReturn(state, run, day);
      continue;
    }
    const stage = run.phase;
    const members = state.members.filter(
      (member) => run.memberIds.includes(member.id) && member.status !== "dead",
    );
    const request = dungeonRequest(run.floor, stage);
    const assessment = assessDungeonEncounter(
      members,
      state.equipment,
      run.floor,
      stage,
      run.stance,
    );
    const expedition: Expedition = {
      id: `${run.id}-${stage}`,
      requestId: request.id,
      memberIds: run.memberIds,
      departedDay: run.departedDay,
      returnDay: run.returnDay,
      readiness: 1,
      mission: missionPlan(assessment),
      status: "active",
    };
    const won = resolveMissionOutcome(state, expedition, request, day);
    const fought = !assessment.reason.startsWith(
      "Tim mundur sebelum bertarung",
    );
    if (fought)
      for (const member of members) {
        if (member.status === "dead") continue;
        member.fatigue = clamp(member.fatigue + 6);
        member.mood = clamp(member.mood - 2);
      }
    if (!won) {
      const text = assessment.reason;
      run.log.push({ day, text });
      beginReturn(state, run, day, "retreated");
      report(
        state,
        run,
        day,
        `${stage}-failed`,
        run.outcome === "fallen"
          ? `Tim gugur di Silverdeep · Lantai ${run.floor}`
          : `Tim mundur dari Silverdeep · Lantai ${run.floor}`,
        text,
      );
      continue;
    }
    run.encountersWon++;
    const boss = stage === "boss";
    run.coins += boss ? 40 + run.floor * 18 : 15 + run.floor * 4;
    const rng = seededRandom(
      (state.eventSystem?.seed ?? 1) ^
        seedFromString(`${run.id}-ordinary-drop`),
    );
    if (boss || rng() < 0.35) run.pendingDrops.push(rollDrop(state, run, boss));
    if (state.eventSystem)
      state.eventSystem.guildXp += boss ? 10 + run.floor * 3 : 3;
    if (boss) {
      run.firstClear =
        state.dungeon!.clearedFloors[String(run.floor)] === undefined;
      state.dungeon!.clearedFloors[String(run.floor)] ??= day;
      if (run.floor === 10 && run.firstClear) {
        run.pendingDrops.push({
          id: `${run.id}-heart`,
          name: "Liontin Jantung Silverdeep",
          type: "Aksesori",
          slot: "accessory",
          rarity: "Langka",
          condition: 100,
          price: 600,
          combat: {
            stats: { defense: 8, resistance: 10 },
            attributes: { willpower: 3 },
          },
        });
      }
      const text = `Bos lantai ${run.floor} dikalahkan.${run.floor < 10 && run.firstClear ? ` Lantai ${run.floor + 1} kini terbuka untuk seluruh guild.` : run.floor === 10 && run.firstClear ? " Seluruh Silverdeep telah ditaklukkan." : ""}`;
      run.log.push({ day, text });
      report(
        state,
        run,
        day,
        "boss-cleared",
        `Silverdeep · Lantai ${run.floor} ditaklukkan`,
        text,
      );
      beginReturn(state, run, day, "cleared");
    } else {
      run.log.push({
        day,
        text: "Penghuni lantai dikalahkan. Tim bersiap menghadapi bos.",
      });
      run.phase = "boss";
      run.nextActionDay = day + 1;
      report(
        state,
        run,
        day,
        "inhabitants-cleared",
        `Silverdeep · Jalan menuju bos terbuka`,
        `Penghuni lantai ${run.floor} dikalahkan. Tim melanjutkan dengan kondisi kesehatan dan stamina saat ini.`,
      );
    }
  }
  return state;
}
