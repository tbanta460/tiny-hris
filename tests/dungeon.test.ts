import * as balanceFixtures from "./fixtures/endgame";
import assert from "node:assert/strict";
import test from "node:test";
import {
  dungeonFloor,
  dungeonFloors,
  highestDungeonFloor,
  dungeonDropChances,
  dungeonJourney,
  previewDungeon,
  assessDungeonEncounter,
  dungeonRequest,
} from "../src/Data/dungeon";
import { missionMoodLoss } from "../src/Data/memberCondition";
import { dungeonEncounterFatigue } from "../src/Data/dungeon";
import { assessMission } from "../src/Data/mission";
import { encounterSkillProfile } from "../src/Data/monsters";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { enterDungeon, advanceDungeonDay } from "../src/server/guild/dungeon";
import { allocateLoot } from "../src/server/guild/memberEquipment";
import { setDebugCalendar } from "../src/server/guild/debugCalendar";
import { guildRules } from "../src/server/guild/rules";
import { parseGuildMutation } from "../src/server/guild/commands";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { Adventurer, GuildNotice, GuildState } from "../src/Types/guild";

function member(job: Adventurer["job"], power = 1000): Adventurer {
  const base = createGuildStart().members[0];
  return {
    ...base,
    id: job,
    name: job,
    job,
    rank: 1,
    level: 1,
    status: "ready",
    availableDay: undefined,
    injury: undefined,
    health: 100,
    mood: 100,
    fatigue: 0,
    skills: [],
    attributes: {
      strength: power,
      vitality: power,
      agility: power,
      intelligence: power,
      willpower: power,
      perception: power,
    },
  };
}
function start(team = [member("Archer"), member("Priest")]): GuildState {
  const state = normalizeWorld(createGuildStart(), 77);
  state.gold = 100000;
  state.members = team;
  state.eventSystem!.schedulingEnabled = false;
  return state;
}
function tick(state: GuildState): GuildState {
  const day = state.day + 1;
  return { ...advanceDungeonDay(state, day), day };
}
function finish(state: GuildState): GuildState {
  for (
    let i = 0;
    i < 20 && state.dungeon!.runs.some((run) => run.phase !== "completed");
    i++
  )
    state = tick(state);
  assert.ok(state.dungeon!.runs.every((run) => run.phase === "completed"));
  return state;
}

test("old saves start at floor one and boss progress survives normalization", () => {
  const old = createGuildStart();
  delete old.dungeon;
  let state = normalizeWorld(old);
  assert.equal(highestDungeonFloor(state), 1);
  state.dungeon!.clearedFloors["1"] = 2;
  state = normalizeWorld(state);
  assert.equal(highestDungeonFloor(state), 2);
  state.dungeon!.clearedFloors["5"] = 3;
  assert.equal(
    highestDungeonFloor(state),
    2,
    "out-of-order boss records cannot skip locked floors",
  );
});

test("floor data covers all ten bosses and loot rarity increases monotonically", () => {
  assert.equal(dungeonFloors.length, 10);
  for (let floor = 1; floor <= 10; floor++) {
    const definition = dungeonFloor(floor)!;
    assert.ok(definition.inhabitants.id !== definition.boss.id);
    for (const boss of [true, false]) {
      const chances = dungeonDropChances(floor, boss);
      assert.ok(
        Math.abs(Object.values(chances).reduce((a, b) => a + b) - 100) < 1e-9,
      );
      assert.ok(Object.values(chances).every((chance) => chance >= 0));
      if (floor > 1)
        assert.ok(chances.Rare > dungeonDropChances(floor - 1, boss).Rare);
    }
    assert.ok(
      dungeonDropChances(floor).Rare > dungeonDropChances(floor, false).Rare,
    );
  }
});

test("server denies locked floors, invalid parties, unavailable members, missing routes and insufficient funds without charging", () => {
  const state = start();
  const before = structuredClone(state);
  assert.ok(enterDungeon(state, 2, ["Archer"], "safe"));
  assert.deepEqual(state, before);
  for (const ids of [
    [],
    ["Archer", "Archer"],
    ["missing"],
    ["Archer", "Priest", "a", "b", "c"],
  ])
    assert.ok(enterDungeon(state, 1, ids, "safe"));
  state.members[0].status = "academy";
  assert.ok(enterDungeon(state, 1, ["Archer"], "safe"));
  state.members[0].status = "ready";
  delete state.world.discovered.silverdeep;
  assert.ok(enterDungeon(state, 1, ["Archer"], "safe"));
  state.world.discovered.silverdeep = 1;
  state.gold = 0;
  assert.ok(enterDungeon(state, 1, ["Archer"], "safe"));
});

test("only the boss unlocks next floor; loot is unavailable until return and settlements are idempotent", () => {
  let state = start();
  assert.equal(enterDungeon(state, 1, ["Archer", "Priest"], "balanced"), null);
  assert.ok(enterDungeon(state, 1, ["Archer"], "safe"), "one team at a time");
  const journey = dungeonJourney(state)!;
  for (let i = 0; i < journey.oneWayDays + 1; i++) state = tick(state);
  assert.equal(state.dungeon!.runs[0].phase, "boss");
  assert.equal(highestDungeonFloor(state), 1);
  assert.equal(state.loot!.length, 0);
  const healthAfterFirst = state.members[0].health;
  assert.equal(state.members[0].fatigue, 7);
  state = tick(state);
  assert.equal(highestDungeonFloor(state), 2);
  assert.equal(state.dungeon!.runs[0].phase, "returning");
  assert.ok(state.members[0].health <= healthAfterFirst);
  assert.equal(state.members[0].fatigue, 16);
  assert.equal(state.loot!.length, 0);
  state = finish(state);
  assert.equal(state.loot!.length, 1);
  assert.ok(state.loot![0].itemIds.length >= 1);
  assert.ok(state.members.every((member) => member.status === "ready"));
  assert.equal(state.members[0].rank, 1);
  const after = structuredClone(state);
  state = advanceDungeonDay(state, state.day);
  assert.deepEqual(state, after);
  const batch = state.loot![0];
  assert.equal(allocateLoot(state, batch.id, batch.itemIds[0], "Archer"), null);
  assert.ok(allocateLoot(state, batch.id, batch.itemIds[0], "Priest"));
});

test("an all-melee party cannot hit flying bosses even with enormous stats", () => {
  const team = [member("Warrior", 10000)];
  for (const stance of ["safe", "balanced", "determined"] as const) {
    const assessment = assessDungeonEncounter(team, [], 2, "boss", stance);
    assert.equal(assessment.canComplete, false);
    assert.equal(assessment.likelySuccess, false);
    assert.match(assessment.reason, /reach/);
  }
});

test("safe stance withdraws before overwhelming encounters without boss rewards or unlocks", () => {
  let state = start([member("Warrior", 1)]);
  const before = state.members[0].health;
  assert.equal(enterDungeon(state, 1, ["Warrior"], "safe"), null);
  state = finish(state);
  assert.equal(state.dungeon!.runs[0].outcome, "retreated");
  assert.equal(state.members[0].health, before);
  assert.equal(highestDungeonFloor(state), 1);
  assert.equal(state.loot!.length, 0);
});

test("poison is applied per encounter and equipped Cleanse mitigates dose in the shared battle engine", () => {
  const definition = dungeonFloor(3)!;
  const warrior = member("Warrior", 55);
  const priest = {
    ...member("Priest", 55),
    skills: ["cleanse"],
    equippedSkills: { active: ["cleanse"], passive: [] },
  };
  assert.ok(
    encounterSkillProfile(definition.boss, 1, [warrior]).poisonPercent >
      encounterSkillProfile(definition.boss, 1, [warrior, priest])
        .poisonPercent,
  );
  const clean = structuredClone(definition.boss);
  clean.skills = [];
  const poisoned = assessMission(
    [warrior],
    dungeonRequest(3, "boss"),
    [],
    "determined",
    definition.boss,
  );
  const plain = assessMission(
    [warrior],
    dungeonRequest(3, "boss"),
    [],
    "determined",
    clean,
  );
  assert.ok(poisoned.risks[0].healthLoss > plain.risks[0].healthLoss);
});

test("preview carries fatigue and health between inhabitants and boss", () => {
  const team = [
    member("Warrior", 60),
    member("Archer", 60),
    member("Priest", 60),
  ];
  const preview = previewDungeon(team, [], 1, "balanced");
  assert.equal(preview.length, 2);
  assert.equal(team[0].fatigue, 0, "preview must not mutate original members");
  const tired = structuredClone(team);
  for (const risk of preview[0].assessment.risks) {
    const member = tired.find((member) => member.id === risk.memberId)!;
    member.health = Math.max(1, member.health - risk.healthLoss);
    member.mood -= missionMoodLoss(
      risk.healthLoss,
      risk.critical,
      false,
      member.fatigue,
    );
    member.fatigue += dungeonEncounterFatigue(1, false);
    if (risk.critical || member.health < 70)
      member.injury = "Assignment injury";
  }
  assert.deepEqual(
    preview[1].assessment,
    assessDungeonEncounter(tired, [], 1, "boss", "balanced"),
  );
});

test("floor ten first-clear bonus occurs once, repeat runs keep permanent progress and generate unique loot", () => {
  const { veteran, gear } = balanceFixtures;
  const team = [
    veteran("Archer", "Archer"),
    veteran("Mage", "Mage"),
    veteran("Mage", "Mage2"),
    veteran("Priest", "Priest"),
  ];
  let state = start(team);
  state.equipment = gear(team);
  for (let floor = 1; floor < 10; floor++)
    state.dungeon!.clearedFloors[String(floor)] = 1;
  assert.equal(
    enterDungeon(state, 10, ["Archer", "Mage", "Mage2", "Priest"], "balanced"),
    null,
  );
  state = finish(state);
  assert.equal(highestDungeonFloor(state), 10);
  assert.equal(Object.keys(state.dungeon!.clearedFloors).length, 10);
  assert.equal(
    state.equipment.filter(
      (item) => item.name === "Heart of Silverdeep Pendant",
    ).length,
    1,
  );
  state.members = state.members.map((m) => ({
    ...m,
    health: 100,
    fatigue: 0,
    mood: 100,
    status: "ready" as const,
    injury: undefined,
  }));
  assert.equal(
    enterDungeon(state, 10, ["Archer", "Mage", "Mage2", "Priest"], "balanced"),
    null,
  );
  state = finish(state);
  assert.equal(state.dungeon!.runs[1].firstClear, false);
  assert.equal(
    state.equipment.filter(
      (item) => item.name === "Heart of Silverdeep Pendant",
    ).length,
    1,
  );
  assert.equal(
    new Set(state.equipment.map((item) => item.id)).size,
    state.equipment.length,
  );
});

test("partial loot survives retreat at boss and remains allocatable after return", () => {
  let state = start();
  enterDungeon(state, 1, ["Archer", "Priest"], "safe");
  while (state.dungeon!.runs[0].phase === "inhabitants") state = tick(state);
  const run = state.dungeon!.runs[0];
  run.pendingDrops.push({
    id: "partial-drop",
    name: "Hasil ruang pertama",
    type: "Armor",
    rarity: "Common",
    condition: 100,
  });
  state.members.forEach((member) => {
    member.fatigue = 80;
  });
  state = finish(state);
  assert.equal(state.dungeon!.runs[0].outcome, "retreated");
  assert.equal(highestDungeonFloor(state), 1);
  assert.ok(
    state.equipment.some((item) => item.id === "partial-drop" && item.lootId),
  );
});

test("determined defeat can permanently kill members and carried gear is lost", () => {
  let state = start([member("Archer", 1)]);
  for (let floor = 1; floor < 10; floor++)
    state.dungeon!.clearedFloors[String(floor)] = 1;
  // Select a seed whose deterministic casualty draw is lethal for this run.
  for (let seed = 1; seed < 100; seed++) {
    const candidate = structuredClone(state);
    candidate.eventSystem!.seed = seed;
    candidate.equipment.push({
      id: "carried",
      name: "Busur",
      type: "Weapon",
      rarity: "Common",
      condition: 100,
      ownerId: "Archer",
      holderId: "Archer",
    });
    enterDungeon(candidate, 10, ["Archer"], "determined");
    const ended = finish(candidate);
    if (ended.members[0].status === "dead") {
      state = ended;
      break;
    }
  }
  assert.equal(state.members[0].status, "dead");
  assert.equal(
    state.equipment.find((item) => item.id === "carried")!.lost,
    true,
  );
  assert.equal(state.dungeon!.runs[0].outcome, "fallen");
  assert.equal(state.loot!.length, 0);
  assert.equal(state.dungeon!.clearedFloors["10"], undefined);
});

test("admin calendar translates active dungeon dates without resolving a fight", () => {
  const state = start();
  enterDungeon(state, 1, ["Archer"], "balanced");
  const moved = setDebugCalendar(state, 2, 26);
  const delta = moved.day - state.day;
  assert.equal(
    moved.dungeon!.runs[0].nextActionDay - state.dungeon!.runs[0].nextActionDay,
    delta,
  );
  assert.equal(
    moved.dungeon!.runs[0].returnDay - state.dungeon!.runs[0].returnDay,
    delta,
  );
  assert.equal(moved.dungeon!.runs[0].phase, "inhabitants");
  assert.equal(highestDungeonFloor(moved), 1);
});

test("command parser rejects invalid dungeon payloads", () => {
  for (const command of [
    ["enterDungeon", 0, ["a"], "safe"],
    ["enterDungeon", 11, ["a"], "safe"],
    ["enterDungeon", 1.5, ["a"], "safe"],
    ["enterDungeon", 1, ["a", "a"], "safe"],
    ["enterDungeon", 1, [], "safe"],
    ["enterDungeon", 1, ["a"], "force"],
    ["enterDungeon", 1, ["a"], "safe", { cleared: true }],
  ])
    assert.equal(parseGuildMutation({ revision: 0, command }), null);
  assert.ok(
    parseGuildMutation({
      revision: 0,
      command: ["enterDungeon", 1, ["a"], "safe"],
    }),
  );
});

test("Next Day integrates dungeon progress and reset clears all dungeon records", () => {
  let state = { ...start(), notice: null as GuildNotice | null };
  const rules = guildRules(
    () => state,
    (update) => {
      state = { ...state, ...update };
    },
  );
  assert.equal(rules.enterDungeon(1, ["Archer", "Priest"], "balanced"), true);
  for (let i = 0; i < 12 && state.dungeon!.runs[0].phase !== "completed"; i++)
    rules.nextDay();
  assert.equal(highestDungeonFloor(state), 2);
  assert.equal(state.dungeon!.runs[0].phase, "completed");
  assert.ok(state.loot!.length);
  rules.reset();
  state = { ...normalizeWorld(state), notice: state.notice };
  assert.equal(highestDungeonFloor(state), 1);
  assert.equal(state.dungeon!.runs.length, 0);
});

test("dungeon income pays daily upkeep and is reported without double payment or false insolvency", () => {
  let state = {
    ...start([member("Archer")]),
    notice: null as GuildNotice | null,
  };
  enterDungeon(state, 1, ["Archer"], "balanced");
  const run = state.dungeon!.runs[0];
  run.phase = "returning";
  run.outcome = "cleared";
  run.returnDay = state.day + 1;
  run.nextActionDay = state.day + 1;
  run.coins = 100;
  run.encountersWon = 2;
  state.members[0].availableDay = run.returnDay;
  state.gold = 0;
  const trust = state.publicTrust;
  const rules = guildRules(
    () => state,
    (update) => {
      state = { ...state, ...update };
    },
  );
  rules.nextDay();
  assert.equal(
    state.gold,
    52,
    "70 silver guild share minus 18 silver daily upkeep",
  );
  assert.equal(state.members[0].gold, 60);
  assert.equal(state.publicTrust, trust);
  const ledger = state.reports.find(
    (report) => report.id === `ledger-${state.day}`,
  )!;
  assert.equal(ledger.gold, 52);
  assert.match(ledger.body, /Assignment income: 70 silver/);
});

test("database persistence prevents rerolls, duplicate dispatches and stale settlements", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "dungeon-save", start());
    const blocked = await updateGuildSave(db, "dungeon-save", 0, [
      "enterDungeon",
      2,
      ["Archer"],
      "balanced",
    ]);
    assert.equal(blocked!.ok, false);
    let result = await updateGuildSave(db, "dungeon-save", 0, [
      "enterDungeon",
      1,
      ["Archer", "Priest"],
      "balanced",
    ]);
    assert.ok(result!.ok);
    const conflict = await updateGuildSave(db, "dungeon-save", 0, [
      "enterDungeon",
      1,
      ["Archer"],
      "safe",
    ]);
    assert.ok(conflict && "conflict" in conflict);
    for (
      let i = 0;
      i < 12 && result!.state.dungeon!.runs[0].phase !== "completed";
      i++
    ) {
      result = await updateGuildSave(db, "dungeon-save", result!.revision, [
        "nextDay",
      ]);
      assert.ok(result!.ok);
      const loaded = await getGuildSave(db, "dungeon-save");
      assert.deepEqual(loaded.state.dungeon, result!.state.dungeon);
    }
    assert.equal(highestDungeonFloor(result!.state), 2);
    assert.ok(result!.state.loot!.length);
    const first = await getGuildSave(db, "dungeon-save");
    const second = await getGuildSave(db, "dungeon-save");
    assert.deepEqual(first.state.equipment, second.state.equipment);
  } finally {
    await db.close();
  }
});
