import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWorld } from "../src/server/guild/world";
import { createGuildStart } from "./fixtures/experiencedGuild";
import { guildRules } from "../src/server/guild/rules";
import { triggerMonsterAttack } from "../src/server/guild/monsterAttack";
import {
  registerBattleRemains,
  triggerEpidemic,
  resolveEpidemicObjective,
  advanceEpidemicWorld,
} from "../src/server/guild/epidemic";
import { generateEpidemicSchedule } from "../src/Data/epidemic";
import { localScores, regionalScores } from "../src/Data/world";
import { parseGuildMutation } from "../src/server/guild/commands";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { GuildNotice, GuildState } from "../src/Types/guild";
import type { EpidemicAction } from "../src/Types/epidemic";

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
    },
  };
}
function addBody(
  state: GuildState,
  id = "test",
  site = "west-fields",
  monster = "thorn-wolf",
) {
  registerBattleRemains(
    state,
    {
      id,
      locationId: "alderfall",
      siteId: site,
      encounter: { monsterId: monster, count: 2 },
    },
    state.day,
  );
}
function finish(state: GuildState, action: EpidemicAction) {
  const job = state.requests.find(
    (item) => item.epidemicAction === action && item.status === "open",
  )!;
  assert.ok(job, action);
  assert.equal(resolveEpidemicObjective(state, job, state.day), null);
  job.status = "completed";
  return job;
}

test("battle objective creates one cleanup before return; crystal and distant corpses do not contaminate water", () => {
  const p = player();
  triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", true);
  const hunt = p.state().requests.find((item) => item.eventAction === "hunt")!;
  p.dispatch(hunt.id);
  p.day();
  p.day();
  const state = p.state();
  assert.equal(state.expeditions[0].status, "active");
  assert.equal(state.world.remains.length, 1);
  assert.equal(state.world.remains[0].day, 3);
  assert.equal(
    state.requests.filter(
      (item) => item.remainsId === state.world.remains[0].id,
    ).length,
    1,
  );
  registerBattleRemains(state, hunt, 3);
  assert.equal(state.world.remains.length, 1);
  const safe = player();
  addBody(safe.state(), "crystal", "west-fields", "marsh-slime");
  addBody(safe.state(), "distant", "granary");
  for (let i = 0; i < 8; i++) safe.day();
  assert.equal(safe.state().epidemics!.outbreaks.length, 0);
  assert.ok(
    safe.state().world.remains.every((item) => item.waterRiskDay === undefined),
  );
});

test("cleanup on the deadline resolves at destination and prevents an outbreak", () => {
  const p = player();
  addBody(p.state());
  p.day();
  p.day();
  const job = p
    .state()
    .requests.find((item) => item.epidemicAction === "cleanup")!;
  assert.equal(p.state().world.remains[0].waterRiskDay, 4);
  p.dispatch(job.id);
  p.day();
  assert.equal(p.state().world.remains[0].handledDay, 4);
  assert.equal(p.state().epidemics!.outbreaks.length, 0);
  assert.equal(p.state().expeditions[0].status, "active");
  p.day();
  p.day();
  assert.equal(p.state().epidemics!.outbreaks.length, 0);
  assert.equal(p.state().eventSystem!.guildXp, 12);
});

test("failed cleanup leaves a source; concurrent corpses merge into one outbreak with distinct sources", () => {
  const p = player();
  addBody(p.state(), "one");
  addBody(p.state(), "two", "well");
  const job = p
    .state()
    .requests.find((item) => item.epidemicAction === "cleanup")!;
  p.dispatch(job.id);
  p.state().expeditions[0].readiness = 0;
  for (let i = 0; i < 3; i++) p.day();
  assert.equal(p.state().world.remains[0].handledDay, undefined);
  const outbreak = p.state().epidemics!.outbreaks[0];
  assert.equal(p.state().epidemics!.outbreaks.length, 1);
  assert.equal(outbreak.sources.length, 2);
  for (let i = 0; i < 4; i++) p.day();
  assert.equal(p.state().epidemics!.outbreaks.length, 1);
  assert.equal(p.state().epidemics!.outbreaks[0].sources.length, 2);
  const open = p
    .state()
    .requests.filter(
      (item) =>
        item.epidemicId === outbreak.id &&
        ["open", "active"].includes(item.status),
    );
  for (const action of ["care", "water", "purify"])
    assert.equal(
      open.filter((item) => item.epidemicAction === action).length,
      1,
    );
});

test("cleanup does not erase water contamination or illness; water, care and purification have distinct effects", () => {
  const p = player();
  addBody(p.state());
  for (let i = 0; i < 5; i++) p.day();
  let state = p.state();
  let outbreak = state.epidemics!.outbreaks[0];
  const before = outbreak.illness;
  const contamination = outbreak.contamination;
  finish(state, "cleanup");
  assert.equal(outbreak.illness, before);
  assert.equal(outbreak.contamination, contamination);
  finish(state, "water");
  assert.equal(outbreak.contamination, contamination);
  const protectedScores = localScores(state, "alderfall")!;
  finish(state, "care");
  finish(state, "purify");
  assert.equal(outbreak.contamination, 0);
  assert.equal(outbreak.illness, before);
  assert.ok(protectedScores.health < 92);
  p.day();
  state = p.state();
  outbreak = state.epidemics!.outbreaks[0];
  assert.ok(outbreak.illness < before);
  while (outbreak.status !== "resolved" && p.state().day < 30) {
    p.day();
    outbreak = p.state().epidemics!.outbreaks[0];
  }
  assert.equal(outbreak.status, "resolved");
  assert.equal(localScores(p.state(), "alderfall")!.health, 92);
  const xp = p.state().eventSystem!.guildXp;
  p.day();
  p.day();
  assert.equal(p.state().eventSystem!.guildXp, xp);
  assert.equal(
    p.state().eventSystem!.rewardedEvents.filter((id) => id === outbreak.id)
      .length,
    1,
  );
});

test("unknown source needs investigation; an unhandled body can recontaminate cleaned water", () => {
  const p = player();
  triggerEpidemic(p.state(), "alderfall", "low", true);
  assert.equal(
    p.state().requests.some((item) => item.epidemicAction === "purify"),
    false,
  );
  finish(p.state(), "investigate");
  assert.ok(
    p.state().requests.some((item) => item.epidemicAction === "purify"),
  );
  addBody(p.state());
  for (let i = 0; i < 3; i++) p.day();
  assert.equal(p.state().epidemics!.outbreaks.length, 1);
  finish(p.state(), "purify");
  assert.equal(p.state().epidemics!.outbreaks[0].contamination, 0);
  p.day();
  assert.ok(p.state().epidemics!.outbreaks[0].contamination > 0);
  assert.ok(
    p
      .state()
      .epidemics!.outbreaks[0].sources.some(
        (item) => item.kind === "remains" && !item.contained,
      ),
  );
});

test("care delivered by a real expedition starts before return and lasts five days; water covers four days", () => {
  const p = player();
  triggerEpidemic(p.state(), "alderfall", "low", true);
  const care = p
    .state()
    .requests.find((item) => item.epidemicAction === "care")!;
  p.dispatch(care.id, ["theo", "rowan"]);
  assert.equal(p.state().expeditions[0].objectiveDay, 3);
  p.day();
  p.day();
  assert.equal(p.state().expeditions[0].status, "active");
  assert.equal(
    p.state().requests.find((item) => item.id === care.id)!.status,
    "completed",
  );
  assert.equal(p.state().epidemics!.outbreaks[0].careUntil, 7);
  while (p.state().day < 7) p.day();
  const supported = p.state().epidemics!.outbreaks[0].illness;
  p.day();
  assert.ok(p.state().epidemics!.outbreaks[0].illness > supported);
  assert.equal(
    p.state().eventSystem!.rewardedRequests.filter((id) => id === care.id)
      .length,
    1,
  );

  const water = player();
  triggerEpidemic(water.state(), "alderfall", "low", true);
  finish(water.state(), "water");
  assert.equal(water.state().epidemics!.outbreaks[0].waterUntil, 4);
  while (water.state().day < 4) water.day();
  assert.equal(water.state().epidemics!.outbreaks[0].illness, 0);
  water.day();
  assert.ok(water.state().epidemics!.outbreaks[0].illness > 0);
});

test("welfare remains local and regional impacts use the existing population/strategic weights", () => {
  const base = normalizeWorld(createGuildStart(), 77);
  const village = structuredClone(base);
  const city = structuredClone(base);
  triggerEpidemic(village, "alderfall", "high", true);
  triggerEpidemic(city, "aurelia", "high", true);
  assert.equal(
    localScores(village, "aurelia")!.health,
    localScores(base, "aurelia")!.health,
  );
  assert.ok(regionalScores(city).health < regionalScores(village).health);
  const p = player();
  triggerEpidemic(p.state(), "alderfall", "low", true);
  const a = p.state().epidemics!.outbreaks[0];
  const jobs = p.state().requests.length;
  advanceEpidemicWorld(p.state(), new Set());
  assert.equal(a.illness, 3);
  assert.equal(p.state().requests.length, jobs);
});

test("epidemic schedules are stable and separate from destruction, with ten-day spacing and no automatic start", () => {
  const state = normalizeWorld(createGuildStart(), 92);
  const original = structuredClone(state.epidemics!.schedule);
  generateEpidemicSchedule(state.epidemics!, 1, 9999);
  assert.deepEqual(state.epidemics!.schedule, original);
  assert.equal(state.epidemics!.outbreaks.length, 0);
  for (let seed = 1; seed <= 80; seed++) {
    const trial = normalizeWorld(createGuildStart(), seed).epidemics!;
    generateEpidemicSchedule(trial, 31, 1200);
    for (const entry of trial.schedule)
      assert.ok(
        entry.plannedDay >= entry.windowStart &&
          entry.plannedDay <= entry.windowEnd,
      );
    for (const region of ["alderfall", "aurelia", "willowmere"]) {
      const days = trial.schedule
        .filter((entry) => entry.regionId === region)
        .map((entry) => entry.plannedDay)
        .sort((a, b) => a - b);
      for (let i = 1; i < days.length; i++)
        assert.ok(days[i] - days[i - 1] >= 10);
    }
  }
  const p = player();
  const schedule = p.state().epidemics!.schedule;
  schedule.splice(0, schedule.length, {
    id: "due",
    seasonKey: "1-0",
    effectGroup: "illness",
    regionId: "alderfall",
    tier: "low",
    plannedDay: 2,
    windowStart: 1,
    windowEnd: 10,
    status: "scheduled",
  });
  triggerMonsterAttack(p.state(), "alderfall", "west-fields", "low", true);
  p.state().eventSystem!.schedulingEnabled = true;
  // Keep only the deliberate monster event; the two primary groups can coexist.
  p.state().eventSystem!.schedule = [];
  p.day();
  assert.equal(p.state().epidemics!.outbreaks.length, 1);
  assert.equal(p.state().eventSystem!.attacks.length, 1);
});

test("admin validation, permission, persistence, stale revisions, migration and reset protect epidemic state", async () => {
  assert.ok(
    parseGuildMutation({
      revision: 0,
      command: ["adminOutbreak", "alderfall", "low"],
    }),
  );
  assert.equal(
    parseGuildMutation({
      revision: 0,
      command: ["adminOutbreak", "alderfall", "extreme"],
    }),
    null,
  );
  const db = await createDatabase(undefined, "memory://");
  try {
    const old = normalizeWorld(createGuildStart(), 15);
    delete old.epidemics;
    await createGuildSave(db, "epidemic-test", old);
    const migrated = await getGuildSave(db, "epidemic-test");
    assert.equal(migrated.state.day, old.day);
    assert.equal(migrated.state.gold, old.gold);
    const denied = await updateGuildSave(db, "epidemic-test", 0, [
      "adminOutbreak",
      "alderfall",
      "low",
    ]);
    assert.equal(denied!.ok, false);
    assert.equal(denied!.revision, 0);
    const bad = await updateGuildSave(
      db,
      "epidemic-test",
      0,
      ["adminRemains", "alderfall", "missing", "thorn-wolf"],
      { allowDebug: true },
    );
    assert.equal(bad!.ok, false);
    const started = await updateGuildSave(
      db,
      "epidemic-test",
      0,
      ["adminOutbreak", "alderfall", "low"],
      { allowDebug: true },
    );
    assert.equal(started!.ok, true);
    const reread = await getGuildSave(db, "epidemic-test");
    assert.deepEqual(reread.state.epidemics, started!.state.epidemics);
    const stale = await updateGuildSave(db, "epidemic-test", 0, ["nextDay"]);
    assert.equal(stale!.ok, false);
    const resolved = await updateGuildSave(
      db,
      "epidemic-test",
      1,
      ["adminResolveEpidemic", started!.state.epidemics!.outbreaks[0].id],
      { allowDebug: true },
    );
    assert.equal(resolved!.state.eventSystem!.guildXp, 0);
    const reset = await updateGuildSave(db, "epidemic-test", 2, ["reset"]);
    assert.equal(reset!.state.epidemics!.outbreaks.length, 0);
    assert.equal(reset!.state.day, 1);
  } finally {
    await db.close();
  }
});
