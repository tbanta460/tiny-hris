import { formatMoney } from "@/Data/currency";
import type { Expedition, GuildEquipment, GuildState } from "@/Types/guild";
import type { DungeonPlan, DungeonRun } from "@/Types/dungeon";
import type { MissionStance, MissionOptions } from "@/Types/mission";
import {
  dungeonEncounterFatigue,
  dungeonEncounterCoins,
  assessDungeonEncounter,
  previewDungeon,
  dungeonCost,
  dungeonDropChances,
  dungeonFloor,
  dungeonJourney,
  dungeonRequest,
  highestDungeonFloor,
  validDungeonPlan,
  dungeonDailyXp,
  dungeonXpMultiplier,
  dungeonLootAttempts,
  dungeonLootChance,
  dungeonExplorationFatigue,
  dungeonGoalLabels,
} from "@/Data/dungeon";
import {
  makeEquipment,
  makeRarityEquipment,
  equipmentRarities,
} from "@/Data/equipment";
import { canDeploy } from "@/Data/guildPrototype";
import { addCertification, addLevelExperience } from "@/Data/memberProgression";
import { seedFromString, seededRandom } from "@/Data/monsterAttack";
import { missionLoadoutError } from "@/Data/tactics";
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
  options?: MissionOptions,
  plan?: DungeonPlan,
): string | null {
  if (plan !== undefined && !validDungeonPlan(plan))
    return "Choose a valid expedition goal and 1–30 exploration days (at least 2 for the boss).";
  if (!Number.isInteger(floor) || !dungeonFloor(floor))
    return "Dungeon floor not found.";
  if (!["safe", "balanced", "determined"].includes(stance))
    return "Invalid expedition stance.";
  if (floor > highestDungeonFloor(state))
    return "Defeat the previous floor’s boss to unlock this floor.";
  if (state.dungeon?.runs.some((run) => run.phase !== "completed"))
    return "Wait for the Silverdeep team to return before sending another expedition.";
  if (!ids.length || ids.length > 4 || new Set(ids).size !== ids.length)
    return "Choose 1–4 different members.";
  const members = ids.map((id) =>
    state.members.find((member) => member.id === id),
  );
  if (members.some((member) => !member || !canDeploy(member)))
    return "Some members are not ready for assignment.";
  const skillError = missionLoadoutError(
    members as NonNullable<(typeof members)[number]>[],
    options,
  );
  if (skillError) return skillError;
  const journey = dungeonJourney(state);
  if (!journey) return "The route to Silverdeep is not open.";
  const cost = dungeonCost(floor);
  if (state.gold < cost) return "Insufficient guild funds for preparation.";
  state.dungeon ??= { version: 1, serial: 0, clearedFloors: {}, runs: [] };
  const preview = previewDungeon(
    members as NonNullable<(typeof members)[number]>[],
    state.equipment,
    floor,
    stance,
    options,
    plan,
  );
  const phaseWorkDays = {
    inhabitants: Math.max(1, preview[0]?.assessment.workDays ?? 1),
    boss: Math.max(1, preview[1]?.assessment.workDays ?? 1),
  };
  const returnDay =
    state.day +
    journey.roundTripDays +
    phaseWorkDays.inhabitants +
    phaseWorkDays.boss;
  const run: DungeonRun = {
    id: `silverdeep-run-${++state.dungeon.serial}`,
    balanceVersion: plan ? 3 : 1,
    ...(plan
      ? {
          goal: plan.goal,
          plannedDays: plan.days,
          explorationDays: 0,
          pendingLevelXp: 0,
          pendingRankXp: 0,
        }
      : {}),
    floor,
    memberIds: ids,
    stance,
    options: structuredClone(options ?? { tactics: "balanced" }),
    phaseWorkDays,
    departedDay: state.day,
    nextActionDay: state.day + journey.oneWayDays + phaseWorkDays.inhabitants,
    returnDay: plan
      ? state.day +
        journey.roundTripDays +
        preview.reduce(
          (total, entry) => total + Math.max(1, entry.assessment.workDays ?? 1),
          0,
        )
      : returnDay,
    returnTravelDays: journey.oneWayDays,
    phase: "inhabitants",
    pendingDrops: [],
    coins: 0,
    encountersWon: 0,
    log: [{ day: state.day, text: `The team departs for floor ${floor}.` }],
  };
  // Keep active runs and a short history. Serial and boss records never reset.
  state.dungeon.runs = [...state.dungeon.runs.slice(-19), run];
  state.gold -= cost;
  for (const member of members) {
    member!.status = "expedition";
    member!.activity = `Silverdeep · Floor ${floor}`;
    member!.availableDay = run.returnDay;
    if (plan) member!.fatigue = clamp(member!.fatigue + journey.oneWayDays * 3);
    member!.idleDays = 0;
  }
  if (plan) schedulePlannedStep(state, run, state.day + journey.oneWayDays);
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

function rollLegacyDrop(
  state: GuildState,
  run: DungeonRun,
  boss: boolean,
): GuildEquipment {
  const rng = seededRandom(
    (state.eventSystem?.seed ?? 1) ^
      seedFromString(`${run.id}-${boss ? "boss" : "inhabitants"}-loot`),
  );
  const chances = {
    Rare: (boss ? 4 : 1) + run.floor * (boss ? 3 : 1),
    Uncommon: (boss ? 22 : 10) + run.floor * 2,
  };
  const roll = rng() * 100;
  const rarity =
    roll < chances.Rare
      ? "Rare"
      : roll < chances.Rare + chances.Uncommon
        ? "Uncommon"
        : "Common";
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
    { Common: 3, Uncommon: 7, Rare: 13 }[rarity] + Math.floor(run.floor / 2);
  const stat =
    base === "shield" || base === "armor"
      ? "defense"
      : recipient.job === "Priest" || recipient.job === "Mage"
        ? "magic"
        : "attack";
  item.name = `${{ Common: "Relic", Uncommon: "Engraved Relic", Rare: "Star Relic" }[rarity]} Silverdeep · ${item.name}`;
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
  outcome: "cleared" | "explored" | "retreated",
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
    member.activity = `Return from Silverdeep · Floor ${run.floor}`;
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
        title: `Silverdeep · Floor ${run.floor}`,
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
        run.balanceVersion === 2 || run.balanceVersion === 3
          ? (run.pendingRankXp ?? 0)
          : run.encountersWon
            ? 6 * run.encountersWon + run.floor
            : 0,
      ),
      run.balanceVersion === 2 || run.balanceVersion === 3
        ? (run.pendingLevelXp ?? 0)
        : run.encountersWon * (15 + run.floor * 3),
    );
    return {
      ...experienced,
      fatigue: clamp(
        member.fatigue +
          (run.balanceVersion === 2 || run.balanceVersion === 3
            ? run.returnTravelDays * 3
            : run.balanceVersion === 1
              ? run.returnTravelDays * 2 * 3
              : 0),
      ),
      status: member.injury ? "rest" : "ready",
      availableDay: undefined,
      activity: member.injury
        ? "Returned · treatment needed"
        : "Returned from Silverdeep",
      mood: clamp(
        member.mood +
          (run.outcome === "cleared" ? 2 : run.outcome === "explored" ? 1 : -5),
      ),
      underRankAssignments: run.encountersWon ? 0 : member.underRankAssignments,
      idleDays: 0,
    };
  });
  report(
    state,
    run,
    day,
    "returned",
    `Silverdeep team returned · Floor ${run.floor}`,
    `${run.outcome === "cleared" ? "The boss was defeated." : "The team ended its exploration before defeating the boss."} ${run.pendingDrops.length} equipment items returned and await allocation. ${formatMoney(income.guildIncome)} enters guild funds; ${formatMoney(income.personalIncome)} shared among members.`,
    income.guildIncome,
  );
  run.log.push({
    day,
    text: `The team returned with ${run.pendingDrops.length} equipment items.`,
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
    if (run.balanceVersion === 2 || run.balanceVersion === 3) {
      advancePlannedStep(state, run, day);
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
      run.options,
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
      "The team withdraws before combat",
    );
    if (fought)
      for (const member of members) {
        if (member.status === "dead") continue;
        member.fatigue = clamp(
          member.fatigue +
            (run.balanceVersion === 1
              ? dungeonEncounterFatigue(run.floor, stage === "boss")
              : 6),
        );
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
          ? `Team lost in Silverdeep · Floor ${run.floor}`
          : `Team withdrew from Silverdeep · Floor ${run.floor}`,
        text,
      );
      continue;
    }
    run.encountersWon++;
    const boss = stage === "boss";
    run.coins +=
      run.balanceVersion === 1
        ? dungeonEncounterCoins(run.floor, boss)
        : boss
          ? 40 + run.floor * 18
          : 15 + run.floor * 4;
    const rng = seededRandom(
      (state.eventSystem?.seed ?? 1) ^
        seedFromString(`${run.id}-ordinary-drop`),
    );
    if (boss || rng() < 0.35)
      run.pendingDrops.push(rollLegacyDrop(state, run, boss));
    if (boss) {
      run.firstClear =
        state.dungeon!.clearedFloors[String(run.floor)] === undefined;
      state.dungeon!.clearedFloors[String(run.floor)] ??= day;
      if (run.floor === 10 && run.firstClear) {
        run.pendingDrops.push({
          id: `${run.id}-heart`,
          name: "Heart of Silverdeep Pendant",
          type: "Accessory",
          slot: "accessory",
          rarity: "Rare",
          condition: 100,
          price: 600,
          combat: {
            stats: { defense: 8, resistance: 10 },
            attributes: { willpower: 3 },
          },
        });
      }
      const text = `Floor boss ${run.floor} defeated.${run.floor < 10 && run.firstClear ? ` Floor ${run.floor + 1} is now open to the entire guild.` : run.floor === 10 && run.firstClear ? " All of Silverdeep has been cleared." : ""}`;
      run.log.push({ day, text });
      report(
        state,
        run,
        day,
        "boss-cleared",
        `Silverdeep · Floor ${run.floor} cleared`,
        text,
      );
      beginReturn(state, run, day, "cleared");
    } else {
      run.log.push({
        day,
        text: "The inhabitants were defeated. The team prepares for the boss.",
      });
      run.phase = "boss";
      run.nextActionDay = day + (run.phaseWorkDays?.boss ?? 1);
      report(
        state,
        run,
        day,
        "inhabitants-cleared",
        `Silverdeep · Path to the boss open`,
        `Floor inhabitants ${run.floor} defeated. The team continues with its current health and stamina.`,
      );
    }
  }
  return state;
}

/** Rolls source, job/type and rarity independently of the dispatched party. */
export function rollDungeonDrop(
  state: GuildState,
  run: DungeonRun,
  boss: boolean,
  index: number,
) {
  const rng = seededRandom(
    (state.eventSystem?.seed ?? 1) ^
      seedFromString(
        `${run.id}-${run.explorationDays ?? 0}-${boss ? "boss" : "search"}-${index}`,
      ),
  );
  const chances = dungeonDropChances(run.floor, boss);
  let roll = rng() * 100;
  let rarity: GuildEquipment["rarity"] = "Common";
  for (const candidate of equipmentRarities) {
    roll -= chances[candidate];
    if (roll < 0) {
      rarity = candidate;
      break;
    }
  }
  const pool = [
    "sword",
    "bow",
    "staff",
    "prayer",
    "armor",
    "shield",
    "robe",
    "pendant",
  ];
  return makeRarityEquipment(
    pool[Math.floor(rng() * pool.length)],
    rarity,
    `${run.id}-drop-${run.pendingDrops.length}`,
    rng(),
  );
}

function schedulePlannedStep(state: GuildState, run: DungeonRun, day: number) {
  const remaining = (run.plannedDays ?? 0) - (run.explorationDays ?? 0);
  if (remaining <= 0) {
    beginReturn(state, run, day, "explored");
    return;
  }
  const members = state.members.filter(
    (m) => run.memberIds.includes(m.id) && m.status !== "dead",
  );
  const stage =
    run.goal === "boss" && run.encountersWon > 0 ? "boss" : "inhabitants";
  const assessment = assessDungeonEncounter(
    members,
    state.equipment,
    run.floor,
    stage,
    "balanced",
    run.options,
    true,
    run.encountersWon,
  );
  const work = Math.max(1, assessment.workDays ?? 1);
  if (work > remaining) {
    run.log.push({
      day,
      text: "The remaining exploration time is too short for another encounter. The team returns with its collected rewards.",
    });
    beginReturn(state, run, day, "explored");
    return;
  }
  run.phase = stage;
  run.phaseWorkDays = { inhabitants: work, boss: work };
  run.nextActionDay = day + work;
  run.returnDay = Math.max(
    run.returnDay,
    run.nextActionDay + run.returnTravelDays,
  );
  for (const member of members) member.availableDay = run.returnDay;
}

function advancePlannedStep(state: GuildState, run: DungeonRun, day: number) {
  const stage = run.phase as "inhabitants" | "boss";
  const members = state.members.filter(
    (m) => run.memberIds.includes(m.id) && m.status !== "dead",
  );
  const assessment = assessDungeonEncounter(
    members,
    state.equipment,
    run.floor,
    stage,
    "balanced",
    run.options,
    true,
    run.encountersWon,
  );
  const beforeCombat = assessment.reason.startsWith(
    "The team withdraws before combat",
  );
  const work = Math.max(1, run.phaseWorkDays?.[stage] ?? 1);
  const request = dungeonRequest(run.floor, stage, run.encountersWon);
  const expedition: Expedition = {
    id: `${run.id}-${run.encountersWon}-${stage}`,
    requestId: request.id,
    memberIds: run.memberIds,
    departedDay: run.departedDay,
    returnDay: run.returnDay,
    readiness: 1,
    mission: missionPlan(assessment),
    status: "active",
  };
  const won = resolveMissionOutcome(state, expedition, request, day);
  if (!beforeCombat)
    for (const member of members)
      if (member.status !== "dead")
        member.fatigue = clamp(
          member.fatigue + dungeonExplorationFatigue(run.floor) * work,
        );
  if (!won) {
    run.log.push({ day, text: assessment.reason });
    beginReturn(state, run, day, "retreated");
    report(
      state,
      run,
      day,
      `failed-${run.encountersWon}`,
      run.outcome === "fallen"
        ? "Silverdeep team lost"
        : "Silverdeep team withdrew",
      assessment.reason,
    );
    return;
  }
  run.explorationDays = (run.explorationDays ?? 0) + work;
  run.encountersWon++;
  run.pendingLevelXp =
    (run.pendingLevelXp ?? 0) +
    Math.round(
      dungeonDailyXp(run.floor, run.balanceVersion) *
        work *
        dungeonXpMultiplier(run.goal!),
    );
  run.pendingRankXp =
    (run.pendingRankXp ?? 0) + work * (2 + Math.floor(run.floor / 3));
  // Preserve the established coin split and one payout per stage, not repeated coin farming.
  if (run.encountersWon === 1)
    run.coins += dungeonEncounterCoins(run.floor, false);
  const rng = seededRandom(
    (state.eventSystem?.seed ?? 1) ^
      seedFromString(`${run.id}-${run.encountersWon}-search`),
  );
  if (stage !== "boss")
    for (let index = 0; index < work * dungeonLootAttempts(run.goal!); index++)
      if (rng() < dungeonLootChance(run.goal!))
        run.pendingDrops.push(rollDungeonDrop(state, run, false, index));
  if (stage === "boss") {
    run.coins += dungeonEncounterCoins(run.floor, true);
    run.pendingLevelXp += dungeonDailyXp(run.floor, run.balanceVersion) * 2;
    run.pendingDrops.push(rollDungeonDrop(state, run, true, 0));
    run.firstClear =
      state.dungeon!.clearedFloors[String(run.floor)] === undefined;
    state.dungeon!.clearedFloors[String(run.floor)] ??= day;
    if (run.floor === 10 && run.firstClear) {
      const pendant = makeRarityEquipment(
        "pendant",
        "Legendary",
        `${run.id}-heart`,
        0.5,
      );
      pendant.name = "Heart of Silverdeep Pendant";
      run.pendingDrops.push(pendant);
    }
    run.log.push({
      day,
      text: `Floor ${run.floor} boss defeated.${run.floor < 10 && run.firstClear ? ` Floor ${run.floor + 1} is now open.` : ""}`,
    });
    report(
      state,
      run,
      day,
      "boss-cleared",
      `Silverdeep · Floor ${run.floor} cleared`,
      run.log.at(-1)!.text,
    );
    beginReturn(state, run, day, "cleared");
    return;
  }
  run.log.push({
    day,
    text: `${dungeonGoalLabels[run.goal!]} · ${run.explorationDays}/${run.plannedDays} exploration days completed. ${run.pendingDrops.length} equipment items secured.`,
  });
  schedulePlannedStep(state, run, day);
}
