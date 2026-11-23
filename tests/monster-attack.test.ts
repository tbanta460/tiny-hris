import assert from "node:assert/strict";
import test from "node:test";
import {
  attackProfiles,
  generateSeasonSchedule,
  guildLevel,
  seedFromString,
  siteKey,
  xpForLevel,
} from "../src/Data/monsterAttack";
import { localScores, locationById } from "../src/Data/world";
import {
  createGuildPrototype,
  createGuildStart,
} from "./fixtures/experiencedGuild";
import { normalizeWorld } from "../src/server/guild/world";
import { guildRules } from "../src/server/guild/rules";
import {
  adminResolveAttack,
  requestRelief,
  triggerMonsterAttack,
} from "../src/server/guild/monsterAttack";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { parseGuildMutation } from "../src/server/guild/commands";
import type { GuildNotice, GuildState } from "../src/Types/guild";

function player(seed = 77) {
  let state = {
    ...normalizeWorld(createGuildStart(), seed),
    notice: null as GuildNotice | null,
  };
  state.eventSystem!.schedulingEnabled = false;
  const rules = guildRules(
    () => state,
    (update) => {
      state = { ...state, ...update };
    },
  );
  return {
    state: () => state,
    day: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, seed), notice: state.notice };
      return state;
    },
    dispatch: (id: string, members = ["elara", "rowan"]) => {
      assert.equal(rules.dispatch(id, members), true, state.notice?.text);
      state = { ...normalizeWorld(state, seed), notice: state.notice };
    },
  };
}

test("season generation is stored, optional, level-aware and spaced per region/effect group", () => {
  const one = normalizeWorld(createGuildStart(), 991);
  const system = one.eventSystem!;
  const before = structuredClone(system.schedule);
  generateSeasonSchedule(system, 1);
  assert.deepEqual(system.schedule, before);
  assert.equal(system.attacks.length, 0);
  assert.equal(Object.keys(system.sites).length, 0);
  assert.ok(system.schedule.every((entry) => entry.tier === "low"));
  assert.deepEqual(
    normalizeWorld(createGuildStart(), 991).eventSystem!.schedule,
    before,
  );
  system.guildXp = xpForLevel(8);
  generateSeasonSchedule(system, 1);
  assert.deepEqual(
    system.schedule,
    before,
    "level changes must not reroll the current season",
  );
  let empty = false;
  let simultaneous = false;
  let stronger = false;
  for (let seed = 0; seed < 300; seed++) {
    const trial = normalizeWorld(createGuildStart(), seed).eventSystem!;
    trial.guildXp = xpForLevel(8);
    generateSeasonSchedule(trial, 31);
    const schedule = trial.schedule.filter(
      (entry) => entry.seasonKey === "1-1",
    );
    empty ||= schedule.length === 0;
    stronger ||= schedule.some((entry) => entry.tier !== "low");
    simultaneous ||= schedule.some((entry, index) =>
      schedule.some(
        (other, i) =>
          i !== index &&
          other.regionId !== entry.regionId &&
          other.plannedDay === entry.plannedDay,
      ),
    );
    const slots = new Set<string>();
    for (const entry of trial.schedule) {
      assert.ok(
        entry.plannedDay >= entry.windowStart &&
          entry.plannedDay <= entry.windowEnd,
      );
      const key = `${entry.regionId}-${entry.windowStart}-${entry.effectGroup}`;
      assert.equal(slots.has(key), false);
      slots.add(key);
    }
    for (const region of attackProfiles) {
      const days = trial.schedule
        .filter((entry) => entry.regionId === region.id)
        .map((entry) => entry.plannedDay)
        .sort((a, b) => a - b);
      for (let i = 1; i < days.length; i++)
        assert.ok(days[i] - days[i - 1] >= 10);
    }
  }
  assert.ok(empty, "a season is allowed to have no event");
  assert.ok(stronger);
  assert.ok(simultaneous, "different regions may be attacked on the same day");
});

test("neglect spreads through settlement sites, destroys stock and escalates quest requirements", () => {
  const p = player();
  const state = p.state();
  const baseline = localScores(state, "alderfall")!;
  assert.equal(
    triggerMonsterAttack(state, "alderfall", "west-fields", "low", true),
    null,
  );
  assert.equal(
    triggerMonsterAttack(state, "aurelia", "west-gate", "medium", true),
    null,
  );
  assert.equal(
    triggerMonsterAttack(state, "willowmere", "watchpost", "high", true),
    null,
  );
  assert.equal(state.eventSystem!.attacks.length, 3);
  assert.equal(
    localScores(state, "alderfall")!.food,
    baseline.food,
    "reserves protect food adequacy initially",
  );
  assert.ok(localScores(state, "alderfall")!.safety < baseline.safety);
  p.day();
  const spread = p.day();
  assert.ok(
    spread.eventSystem!.sites[siteKey("alderfall", "village-square")]
      .occupiedBy,
  );
  while (p.state().day < 7) p.day();
  assert.ok(
    p.state().eventSystem!.sites[siteKey("alderfall", "granary")].occupiedBy,
  );
  assert.ok(
    p.state().eventSystem!.sites[siteKey("alderfall", "village-gate")]
      .occupiedBy,
  );
  const hard = p
    .state()
    .requests.find((request) => request.siteId === "village-gate")!;
  assert.equal(hard.rank, "III");
  assert.equal(hard.eventPriority, "high");
  assert.ok(hard.recommended > 40);
  while (p.state().day < 18) p.day();
  const damaged = p.state();
  assert.equal(damaged.eventSystem!.supplies.alderfall.stock, 0);
  assert.ok(damaged.eventSystem!.supplies.alderfall.shortageDays > 0);
  assert.ok(localScores(damaged, "alderfall")!.food < baseline.food);
  assert.ok(localScores(damaged, "alderfall")!.health < baseline.health);
  assert.equal(
    damaged.world.incidents.length,
    0,
    "no hidden poison or outbreak event is injected",
  );
  assert.equal(
    damaged.requests.some(
      (request) =>
        request.id === "mistwood-spores" || request.id.startsWith("patrol-"),
    ),
    false,
  );
});

test("successful work stops the attack before return travel and awards each XP source once", () => {
  const p = player();
  triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", true);
  const request = p
    .state()
    .requests.find((entry) => entry.eventAction === "hunt")!;
  p.dispatch(request.id);
  assert.equal(p.state().expeditions[0].objectiveDay, 3);
  assert.equal(p.state().expeditions[0].returnDay, 4);
  p.day();
  const resolved = p.day();
  assert.equal(resolved.eventSystem!.attacks[0].status, "resolved");
  assert.equal(
    resolved.eventSystem!.attacks[0].stage,
    0,
    "objective resolves before spread on the same day",
  );
  assert.equal(
    resolved.members.find((member) => member.id === "elara")!.status,
    "expedition",
  );
  assert.equal(resolved.eventSystem!.guildXp, 50);
  assert.equal(resolved.eventSystem!.sites["alderfall/west-fields"].damage, 25);
  const returned = p.day();
  assert.equal(
    returned.members.find((member) => member.id === "elara")!.status,
    "ready",
  );
  assert.equal(returned.eventSystem!.sites["alderfall/west-fields"].damage, 0);
  assert.equal(returned.eventSystem!.guildXp, 55);
  p.day();
  assert.equal(p.state().eventSystem!.guildXp, 55);
});

test("failed handling leaves the occupation active; admin bypass can end it without XP", () => {
  const p = player();
  triggerMonsterAttack(p.state(), "alderfall", "west-fields", "high", true);
  const request = p
    .state()
    .requests.find((entry) => entry.eventAction === "hunt")!;
  p.dispatch(request.id, ["elara", "rowan", "lyra"]);
  p.state().expeditions[0].readiness = 0;
  p.day();
  p.day();
  assert.equal(p.state().eventSystem!.attacks[0].status, "active");
  assert.ok(p.state().eventSystem!.sites["alderfall/west-fields"].occupiedBy);
  assert.equal(
    p.state().eventSystem!.sites["alderfall/west-fields"].damage,
    100,
  );
  assert.equal(adminResolveAttack(p.state(), "attack-1"), null);
  assert.equal(p.state().eventSystem!.guildXp, 0);
  p.day();
  assert.equal(
    p.state().eventSystem!.sites["alderfall/west-fields"].damage,
    50,
  );
  p.day();
  assert.equal(p.state().eventSystem!.sites["alderfall/west-fields"].damage, 0);
  assert.equal(p.state().eventSystem!.guildXp, 0);
});

test("improvised relief arrives at objective time and food adequacy recovers gradually", () => {
  const p = player();
  triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", true);
  p.state().eventSystem!.supplies.alderfall = {
    stock: 0,
    shortageDays: 2,
    foodScore: 0,
  };
  assert.equal(requestRelief(p.state(), "alderfall"), null);
  assert.ok(
    requestRelief(p.state(), "alderfall"),
    "duplicate live relief requests are rejected",
  );
  const request = p
    .state()
    .requests.find((entry) => entry.eventAction === "relief")!;
  p.dispatch(request.id, ["rowan"]);
  assert.equal(p.state().expeditions[0].objectiveDay, 6);
  while (p.state().day < 5) p.day();
  assert.equal(p.state().eventSystem!.supplies.alderfall.stock, 0);
  const arrived = p.day();
  assert.ok(arrived.eventSystem!.supplies.alderfall.stock > 0);
  assert.ok(arrived.eventSystem!.supplies.alderfall.foodScore > 0);
  assert.ok(
    arrived.eventSystem!.supplies.alderfall.foodScore <
      locationById("alderfall")!.baseline!.food,
  );
  assert.equal(
    arrived.members.find((member) => member.id === "rowan")!.status,
    "expedition",
  );
});

test("normal triggers obey cooldown, while admin can bypass it at another valid site", () => {
  const p = player();
  assert.equal(
    triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", false),
    null,
  );
  adminResolveAttack(p.state(), "attack-1");
  assert.ok(
    triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", false),
  );
  assert.equal(
    triggerMonsterAttack(p.state(), "alderfall", "west-fields", "high", true),
    null,
  );
  assert.ok(
    triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", true),
    "cannot overwrite site ownership",
  );
});

test("saved schedules activate only when due; conflicts expire in their own window and active attacks cross seasons", () => {
  const p = player(80);
  const system = p.state().eventSystem!;
  system.schedulingEnabled = true;
  system.schedule = [
    {
      id: "scheduled-test",
      seasonKey: "1-0",
      effectGroup: "destruction",
      regionId: "alderfall",
      siteId: "west-fields",
      tier: "low",
      plannedDay: 3,
      windowStart: 1,
      windowEnd: 10,
      status: "scheduled",
      attackId: null,
      reason: null,
    },
  ];
  p.day();
  assert.equal(p.state().eventSystem!.attacks.length, 0);
  p.day();
  assert.equal(p.state().eventSystem!.attacks.length, 1);
  assert.equal(p.state().eventSystem!.attacks[0].startDay, 3);
  assert.equal(p.state().eventSystem!.schedule[0].status, "active");
  p.day();
  assert.equal(p.state().eventSystem!.attacks.length, 1);

  const conflict = player(81);
  triggerMonsterAttack(
    conflict.state(),
    "alderfall",
    "west-fields",
    "low",
    true,
  );
  conflict.state().eventSystem!.schedulingEnabled = true;
  conflict.state().eventSystem!.schedule = [
    {
      ...system.schedule[0],
      plannedDay: 2,
      status: "scheduled",
      attackId: null,
    },
  ];
  conflict.day();
  assert.equal(conflict.state().eventSystem!.schedule[0].status, "scheduled");
  assert.ok(conflict.state().eventSystem!.schedule[0].reason);
  adminResolveAttack(conflict.state(), "attack-1");
  while (conflict.state().day < 11) conflict.day();
  assert.equal(conflict.state().eventSystem!.schedule[0].status, "skipped");
  assert.equal(conflict.state().eventSystem!.attacks.length, 1);

  const carried = player(82);
  carried.state().day = 29;
  triggerMonsterAttack(carried.state(), "willowmere", "watchpost", "low", true);
  carried.day();
  carried.day();
  assert.equal(carried.state().eventSystem!.attacks[0].status, "active");
  assert.ok(carried.state().eventSystem!.generatedSeasons.includes("1-1"));
});

test("admin authorization, validation, persistence, migration and reset are enforced server-side", async () => {
  assert.equal(
    parseGuildMutation({
      revision: 0,
      command: ["adminAttack", "alderfall", "west-fields", "invalid"],
    }),
    null,
  );
  assert.equal(
    parseGuildMutation({ revision: 0, command: ["adminSetGuildLevel", 999] }),
    null,
  );
  assert.equal(
    parseGuildMutation({ revision: 0, command: ["adminSetSchedule", "true"] }),
    null,
  );
  const db = await createDatabase(undefined, "memory://");
  try {
    const initial = await createGuildSave(db, "attack-save");
    const command = [
      "adminAttack",
      "alderfall",
      "west-fields",
      "high",
    ] as const;
    const denied = await updateGuildSave(db, "attack-save", 0, [...command]);
    assert.equal(denied?.ok, false);
    assert.equal((await getGuildSave(db, "attack-save")).revision, 0);
    const triggered = await updateGuildSave(
      db,
      "attack-save",
      0,
      [...command],
      { allowDebug: true },
    );
    assert.ok(triggered?.ok);
    assert.equal(
      (await getGuildSave(db, "attack-save")).state.eventSystem!.attacks.length,
      1,
    );
    const stale = await updateGuildSave(db, "attack-save", 0, ["nextDay"]);
    assert.equal(stale?.ok, false);
    const reset = await updateGuildSave(db, "attack-save", 1, ["reset"]);
    assert.ok(reset?.ok);
    assert.deepEqual(reset.state, initial.state);
    const old: GuildState = createGuildPrototype();
    delete old.legacyScenario;
    const migrated = normalizeWorld(old, seedFromString("old-save"));
    assert.equal(migrated.simulationMode, "foundation");
    assert.equal(migrated.westernArc.phase, "resolved");
    assert.equal(
      migrated.requests.some(
        (request) =>
          request.status === "open" &&
          !request.id.startsWith("institution-") &&
          !request.boardTemplateId,
      ),
      false,
    );
    assert.equal(
      migrated.requests.filter(
        (request) => request.status === "open" && request.institutionId,
      ).length,
      2,
    );
    assert.ok(
      migrated.requests.some(
        (request) =>
          request.id === "herbs" &&
          request.status === "active" &&
          request.institutionId === "whitehaven",
      ),
    );
    assert.ok(migrated.eventSystem);
    assert.equal(guildLevel(xpForLevel(5)), 5);
  } finally {
    await db.close();
  }
});
