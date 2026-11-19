import assert from "node:assert/strict";
import test from "node:test";
import {
  forestZones,
  forestZone,
  forestPenalties,
  newForestSystem,
  generateForestSchedule,
} from "../src/Data/forests";
import { monsterById } from "../src/Data/monsters";
import { localScores, regionalScores, locationById } from "../src/Data/world";
import { siteKey } from "../src/Data/monsterAttack";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import {
  triggerForestFire,
  createForestMigration,
  adminExtinguishForest,
  advanceForestWorld,
} from "../src/server/guild/forests";
import {
  triggerMonsterAttack,
  advanceMonsterWorld,
  adminResolveAttack,
} from "../src/server/guild/monsterAttack";
import { guildRules } from "../src/server/guild/rules";
import { setDebugCalendar } from "../src/server/guild/debugCalendar";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { parseGuildMutation } from "../src/server/guild/commands";
import type { Adventurer, GuildNotice } from "../src/Types/guild";
import type { ForestZoneId } from "../src/Types/forest";

function ready(job: Adventurer["job"], power = 90): Adventurer {
  return {
    ...createGuildStart().members[0],
    id: job,
    name: job,
    job,
    level: 10,
    rank: 1,
    status: "ready",
    health: 100,
    mood: 100,
    fatigue: 0,
    injury: undefined,
    death: undefined,
    skills: [],
    attributes: {
      strength: power,
      agility: power,
      vitality: power,
      intelligence: power,
      willpower: power,
      perception: power,
    },
  };
}
function start(seed = 77) {
  let state = {
    ...normalizeWorld(createGuildStart(), seed),
    notice: null as GuildNotice | null,
  };
  state.gold = 100000;
  state.eventSystem!.schedulingEnabled = false;
  state.members = [
    ready("Warrior"),
    ready("Archer"),
    ready("Mage"),
    ready("Priest"),
  ];
  const rules = guildRules(
    () => state,
    (update) => {
      state = { ...state, ...update };
    },
  );
  return {
    state: () => state,
    rules,
    tick: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, seed), notice: state.notice };
      return state;
    },
  };
}
function fire(
  player: ReturnType<typeof start>,
  tier: "low" | "medium" | "high" = "high",
  zone: ForestZoneId = "mistwood",
) {
  assert.equal(triggerForestFire(player.state(), zone, tier, true), null);
  return player.state().forests!.fires.at(-1)!;
}

test("four forest zones have valid fixed species, populations and adjacent destinations", () => {
  assert.equal(forestZones.length, 4);
  for (const zone of forestZones) {
    assert.ok(locationById(zone.locationId));
    assert.ok(
      locationById(zone.regionId)!.sites.some(
        (site) => site.id === zone.targetSite,
      ),
    );
    for (const resident of zone.residents) {
      assert.ok(monsterById(resident.monsterId));
      assert.ok(resident.population > 0);
      assert.ok(resident.flightWeight > 0);
    }
  }
  assert.equal(forestZone("mistwood")!.waterAccess, "far");
  assert.equal(forestZone("riverside-forest")!.waterAccess, "near");
});

test("old saves initialize habitats without changing progress, or rerolling on reload", () => {
  const original = createGuildStart();
  const state = normalizeWorld(original, 91);
  const before = structuredClone(state);
  assert.deepEqual(normalizeWorld(state, 91), before);
  assert.equal(state.day, original.day);
  assert.equal(state.gold, original.gold);
  assert.equal(state.forests!.fires.length, 0);
  assert.equal(state.forests!.zones.mistwood.population["thorn-wolf"], 18);
});

test("natural fires require a dry eligible season, obey cooldown and never replace an active fire", () => {
  const p = start();
  assert.ok(triggerForestFire(p.state(), "mistwood", "low"));
  p.state().day = 31;
  p.state().forests!.dryDays = 4;
  p.state().forests!.zones.mistwood.dryness = 90;
  assert.equal(triggerForestFire(p.state(), "mistwood", "low"), null);
  assert.ok(triggerForestFire(p.state(), "mistwood", "high", true));
  const first = p.state().forests!.fires[0];
  adminExtinguishForest(p.state(), first.id);
  assert.ok(triggerForestFire(p.state(), "mistwood", "low"));
  p.state().day += 10;
  assert.equal(triggerForestFire(p.state(), "mistwood", "low"), null);
});

test("season generation stores candidates only, is deterministic and has ten-day spacing per habitat", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const system = newForestSystem(seed, 31);
    const before = structuredClone(system.zones);
    generateForestSchedule(system, 31, 0);
    const schedule = structuredClone(system.schedule);
    generateForestSchedule(system, 40, 5000);
    assert.deepEqual(system.schedule, schedule);
    assert.deepEqual(system.zones, before);
    assert.equal(system.fires.length, 0);
    assert.ok(system.schedule.length <= 1);
    assert.ok(system.schedule.every((entry) => entry.tier === "low"));
    generateForestSchedule(system, 151, 5000);
    for (const zone of forestZones) {
      const days = system.schedule
        .filter((entry) => entry.zoneId === zone.id)
        .map((entry) => entry.plannedDay)
        .sort((a, b) => a - b);
      for (let i = 1; i < days.length; i++)
        assert.ok(days[i] - days[i - 1] >= 10);
    }
  }
  const winter = newForestSystem(4, 91);
  generateForestSchedule(winter, 91);
  assert.equal(winter.schedule.length, 0);
});

test("small and large fires handled immediately stop pressure at objective time, before return", () => {
  for (const tier of ["low", "high"] as const) {
    const p = start();
    const event = fire(p, tier);
    const request = p
      .state()
      .requests.find((request) => request.forestFireId === event.id)!;
    const population = structuredClone(
      p.state().forests!.zones.mistwood.population,
    );
    assert.equal(
      p.rules.dispatch(
        request.id,
        p.state().members.map((member) => member.id),
        "safe",
      ),
      true,
    );
    const objectiveDay = p.state().expeditions[0].objectiveDay!;
    assert.ok(p.state().expeditions[0].returnDay > objectiveDay);
    while (p.state().day < objectiveDay) p.tick();
    const handled = p.state().forests!.fires[0];
    assert.ok(["contained", "recovering"].includes(handled.status));
    assert.equal(handled.pressure, 0);
    assert.equal(p.state().forests!.migrations.length, 0);
    assert.deepEqual(p.state().forests!.zones.mistwood.population, population);
    assert.equal(p.state().expeditions[0].status, "active");
    assert.equal(
      p.state().requests.find((item) => item.id === request.id)!.status,
      "completed",
    );
    assert.ok(p.state().forests!.zones.mistwood.damage > 0);
  }
});

test("neglect can grow a small fire, displace habitat monsters and never spawn repeated waves", () => {
  const p = start();
  p.state().day = 31;
  p.state().forests!.lastDay = 31;
  p.state().forests!.zones.mistwood.dryness = 90;
  fire(p, "low");
  const original = structuredClone(
    p.state().forests!.zones.mistwood.population,
  );
  for (let day = 0; day < 16; day++) p.tick();
  const event = p.state().forests!.fires[0];
  assert.ok(event.intensity > 30);
  assert.ok(event.pressure >= 45);
  assert.equal(p.state().forests!.migrations.length, 1);
  const group = p.state().forests!.migrations[0];
  assert.ok(
    forestZone("mistwood")!.residents.some(
      (entry) => entry.monsterId === group.monsterId,
    ),
  );
  for (const [id, total] of Object.entries(original))
    assert.equal(
      p.state().forests!.zones.mistwood.population[id] +
        (group.monsterId === id ? group.count : 0),
      total,
    );
  for (let day = 0; day < 4; day++) p.tick();
  assert.equal(p.state().forests!.migrations.length, 1);
});

test("migration is population-capped, idempotent, and cannot manufacture an unavailable species", () => {
  const p = start();
  const event = fire(p);
  const population = p.state().forests!.zones.mistwood.population;
  for (const id of Object.keys(population)) population[id] = 0;
  population["spore-moth"] = 1;
  assert.equal(createForestMigration(p.state(), event), null);
  assert.equal(population["spore-moth"], 0);
  assert.equal(p.state().forests!.migrations[0].count, 1);
  assert.equal(p.state().forests!.migrations[0].monsterId, "spore-moth");
  assert.ok(createForestMigration(p.state(), event));
  adminExtinguishForest(p.state(), event.id);
  p.state().day += 10;
  const second = fire(p);
  assert.ok(createForestMigration(p.state(), second));
  assert.equal(p.state().forests!.migrations.length, 1);
});

test("interception on the arrival day prevents the settlement attack but does not extinguish the fire", () => {
  const p = start();
  const event = fire(p);
  assert.equal(createForestMigration(p.state(), event), null);
  const group = p.state().forests!.migrations[0];
  const request = p
    .state()
    .requests.find((request) => request.forestMigrationId === group.id)!;
  assert.equal(
    p.rules.dispatch(
      request.id,
      p.state().members.map((member) => member.id),
      "balanced",
    ),
    true,
  );
  assert.equal(p.state().expeditions[0].objectiveDay, group.arrivalDay);
  while (p.state().day < group.arrivalDay) p.tick();
  assert.equal(p.state().forests!.migrations[0].status, "resolved");
  assert.equal(
    p
      .state()
      .eventSystem!.attacks.some((attack) => attack.migrationId === group.id),
    false,
  );
  assert.equal(p.state().forests!.fires[0].status, "burning");
});

test("migrant attack retains a fixed cohort while spreading; one victory clears all its occupied sites", () => {
  const p = start();
  const event = fire(p);
  createForestMigration(p.state(), event);
  const id = p.state().forests!.migrations[0].id;
  const count = p.state().forests!.migrations[0].count;
  for (let i = 0; i < 5; i++) p.tick();
  const group = p.state().forests!.migrations.find((group) => group.id === id)!;
  assert.equal(group.status, "attacking");
  const attack = p
    .state()
    .eventSystem!.attacks.find((attack) => attack.id === group.attackId)!;
  assert.ok(attack.stage >= 1);
  const jobs = p
    .state()
    .requests.filter((request) => request.eventId === attack.id);
  assert.ok(jobs.length >= 2);
  assert.ok(jobs.every((request) => request.encounter!.count === count));
  assert.equal(
    p.rules.dispatch(
      jobs[0].id,
      p.state().members.map((member) => member.id),
      "balanced",
    ),
    true,
  );
  const objective = p.state().expeditions[0].objectiveDay!;
  while (p.state().day < objective) p.tick();
  assert.equal(
    p.state().eventSystem!.attacks.find((item) => item.id === attack.id)!
      .status,
    "resolved",
  );
  assert.equal(
    p.state().forests!.migrations.find((group) => group.id === id)!.status,
    "resolved",
  );
  assert.ok(
    Object.values(p.state().eventSystem!.sites).every(
      (site) => site.occupiedBy !== attack.id,
    ),
  );
  assert.equal(
    p
      .state()
      .requests.filter(
        (request) =>
          request.eventId === attack.id && request.status === "completed",
      ).length,
    1,
  );
  const xp = p.state().eventSystem!.guildXp;
  advanceMonsterWorld(p.state(), new Set());
  assert.equal(p.state().eventSystem!.guildXp, xp);
});

test("occupied destinations queue the existing cohort without overwriting another attack or taking more population", () => {
  const p = start();
  const event = fire(p);
  triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", true);
  createForestMigration(p.state(), event);
  const population = structuredClone(
    p.state().forests!.zones.mistwood.population,
  );
  for (let i = 0; i < 3; i++) p.tick();
  assert.equal(p.state().forests!.migrations[0].status, "moving");
  assert.equal(
    p.state().eventSystem!.sites[siteKey("alderfall", "west-fields")]
      .occupiedBy,
    "attack-1",
  );
  assert.deepEqual(p.state().forests!.zones.mistwood.population, population);
  adminResolveAttack(p.state(), "attack-1");
  p.tick();
  assert.equal(p.state().forests!.migrations[0].status, "attacking");
  assert.deepEqual(p.state().forests!.zones.mistwood.population, population);
});

test("admin extinguishing preserves damage and escaped monsters, gives no XP and allows gradual recovery", () => {
  const p = start();
  const event = fire(p);
  createForestMigration(p.state(), event);
  assert.equal(adminExtinguishForest(p.state(), event.id), null);
  assert.equal(p.state().eventSystem!.guildXp, 0);
  assert.equal(p.state().forests!.fires[0].status, "recovering");
  assert.equal(p.state().forests!.migrations[0].status, "moving");
  const damage = p.state().forests!.zones.mistwood.damage;
  p.tick();
  assert.ok(p.state().forests!.zones.mistwood.damage < damage);
  assert.equal(p.state().eventSystem!.guildXp, 0);
  assert.ok(adminExtinguishForest(p.state(), event.id));
});

test("fire affects the correct region and reduces production before reserves run out", () => {
  const p = start();
  const localBefore = localScores(p.state(), "alderfall")!;
  const aureliaBefore = localScores(p.state(), "aurelia")!;
  const globalBefore = regionalScores(p.state());
  fire(p);
  const penalties = forestPenalties(p.state(), "alderfall");
  assert.ok(penalties.food > 0 && penalties.health > 0);
  assert.ok(localScores(p.state(), "alderfall")!.health < localBefore.health);
  assert.deepEqual(localScores(p.state(), "aurelia"), aureliaBefore);
  assert.ok(regionalScores(p.state()).health < globalBefore.health);
  const stock = p.state().eventSystem!.supplies.alderfall.stock;
  p.tick();
  assert.ok(p.state().eventSystem!.supplies.alderfall.stock < stock);
  assert.equal(p.state().eventSystem!.supplies.alderfall.foodScore, 95);
});

test("forest ticks and event rewards do not repeat when the same day is processed again", () => {
  const p = start();
  fire(p);
  p.tick();
  const snapshot = structuredClone(p.state());
  advanceForestWorld(p.state());
  assert.deepEqual(p.state(), snapshot);
});

test("admin calendar shifts forest and migration timers without simulating weather, population, damage or costs", () => {
  const p = start();
  const event = fire(p);
  createForestMigration(p.state(), event);
  const before = structuredClone(p.state());
  const moved = setDebugCalendar(before, 1, 10);
  const delta = moved.day - before.day;
  assert.equal(
    moved.forests!.fires[0].graceUntil - before.forests!.fires[0].graceUntil,
    delta,
  );
  assert.equal(
    moved.forests!.migrations[0].arrivalDay -
      before.forests!.migrations[0].arrivalDay,
    delta,
  );
  assert.deepEqual(moved.forests!.zones, before.forests!.zones);
  assert.equal(moved.gold, before.gold);
  assert.equal(moved.forests!.dryDays, before.forests!.dryDays);
});

test("debug command validation rejects unknown zones, forged tiers, bad ranges and extra rewards", () => {
  for (const command of [
    ["adminForestFire", "missing", "low"],
    ["adminForestFire", "mistwood", "fatal"],
    ["adminForestFire", "mistwood", "low", { xp: 1000 }],
    ["adminForestDryness", "mistwood", -1],
    ["adminForestDryness", "mistwood", 101],
    ["adminForestDryness", "mistwood", 20.5],
    ["adminForestMigration", ""],
    ["adminExtinguishForest", "", "extra"],
  ])
    assert.equal(parseGuildMutation({ revision: 0, command }), null);
  assert.ok(
    parseGuildMutation({
      revision: 0,
      command: ["adminForestFire", "mistwood", "high"],
    }),
  );
});

test("authorization, save reload, stale writes and reset protect forest state and population", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "forest-player");
    const denied = await updateGuildSave(db, "forest-player", 0, [
      "adminForestFire",
      "mistwood",
      "high",
    ]);
    assert.equal(denied!.ok, false);
    const triggered = await updateGuildSave(
      db,
      "forest-player",
      0,
      ["adminForestFire", "mistwood", "high"],
      { allowDebug: true },
    );
    assert.ok(triggered!.ok);
    const id = triggered!.state.forests!.fires[0].id;
    const migrated = await updateGuildSave(
      db,
      "forest-player",
      1,
      ["adminForestMigration", id],
      { allowDebug: true },
    );
    assert.ok(migrated!.ok);
    const stale = await updateGuildSave(
      db,
      "forest-player",
      1,
      ["adminForestMigration", id],
      { allowDebug: true },
    );
    assert.ok(stale && "conflict" in stale);
    assert.deepEqual(
      (await getGuildSave(db, "forest-player")).state.forests,
      migrated!.state.forests,
    );
    const duplicate = await updateGuildSave(
      db,
      "forest-player",
      2,
      ["adminForestMigration", id],
      { allowDebug: true },
    );
    assert.equal(duplicate!.ok, false);
    const reset = await updateGuildSave(db, "forest-player", 2, ["reset"]);
    assert.ok(reset!.ok);
    assert.equal(reset!.state.forests!.fires.length, 0);
    assert.equal(reset!.state.forests!.migrations.length, 0);
    assert.equal(
      reset!.state.forests!.zones.mistwood.population["thorn-wolf"],
      18,
    );
  } finally {
    await db.close();
  }
});
