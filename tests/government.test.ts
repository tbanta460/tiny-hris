import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { guildRules } from "../src/server/guild/rules";
import {
  assessGovernmentCollapse,
  advanceRegionalDistress,
  governmentTestScenario,
} from "../src/server/guild/government";
import { regionalScores, localScores, worldLocations } from "../src/Data/world";
import { governmentLocked, COLLAPSE_DAYS } from "../src/Data/government";
import { setDebugCalendar } from "../src/server/guild/debugCalendar";
import { parseGuildMutation } from "../src/server/guild/commands";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { guildResource } from "../src/server/guild/resources";
import type { GuildNotice } from "../src/Types/guild";
function player() {
  let state = {
    ...normalizeWorld(createGuildStart(7), 7),
    notice: null as GuildNotice | null,
  };
  state.eventSystem!.schedulingEnabled = false;
  const rules = guildRules(
    () => state,
    (patch) => {
      state = { ...state, ...patch };
    },
  );
  return {
    get: () => state,
    rules,
    day: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, 7), notice: state.notice };
      return state;
    },
  };
}

test("one critical need or a single ruined village cannot trigger regional takeover", () => {
  const p = player(),
    state = p.get();
  for (const supply of Object.values(state.eventSystem!.supplies)) {
    supply.foodScore = 0;
    supply.stock = 0;
  }
  for (let i = 0; i < 5; i++) {
    state.day++;
    assessGovernmentCollapse(state);
  }
  assert.equal(state.government!.phase, "normal");
  assert.equal(state.government!.criticalDays, 0);
  governmentTestScenario(state, "collapse");
  state.world.serviceAreas = ["aurelia", "alderfall", "willowmere"];
  for (const region of ["aurelia", "willowmere"] as const) {
    state.world.distress![region] = 0;
    state.eventSystem!.supplies[region].foodScore = 95;
    state.eventSystem!.supplies[region].shortageDays = 0;
    for (const [key, site] of Object.entries(state.eventSystem!.sites))
      if (key.startsWith(region + "/")) {
        site.occupiedBy = null;
        site.damage = 0;
      }
  }
  assert.ok(
    Object.values(localScores(state, "alderfall")!).every((n) => n === 0),
  );
  for (let i = 0; i < 5; i++) {
    state.day++;
    assessGovernmentCollapse(state);
  }
  assert.equal(governmentLocked(state.government), false);
});

test("the three-day warning is recoverable, consecutive, and cannot count reloads or duplicate same-day evaluations", () => {
  const p = player(),
    state = p.get();
  governmentTestScenario(state, "collapse");
  state.day++;
  assessGovernmentCollapse(state);
  assert.equal(state.government!.criticalDays, 1);
  assessGovernmentCollapse(state);
  assert.equal(state.government!.criticalDays, 1);
  state.day++;
  assessGovernmentCollapse(state);
  assert.equal(state.government!.criticalDays, 2);
  // Restore food alone; the other needs remain critical.
  for (const supply of Object.values(state.eventSystem!.supplies))
    supply.foodScore = 80;
  assert.ok(regionalScores(state).food > 10);
  state.day++;
  assessGovernmentCollapse(state);
  assert.equal(state.government!.criticalDays, 0);
  assert.equal(governmentLocked(state.government), false);
  governmentTestScenario(state, "collapse");
  for (let i = 0; i < COLLAPSE_DAYS; i++) {
    state.day++;
    assessGovernmentCollapse(state);
  }
  assert.equal(state.government!.phase, "takeover");
});

test("government improves real conditions before closure, gives no player rewards, and leaves story progress untouched", () => {
  const p = player();
  p.get().stories = {
    main: { chapter: 3, startedDay: 1, complete: false },
    rowan: { chapter: 2, startedDay: 1, complete: false },
  };
  const stories = structuredClone(p.get().stories);
  governmentTestScenario(p.get(), "collapse");
  p.day();
  p.day();
  p.day();
  const start = structuredClone(p.get());
  assert.equal(start.government!.phase, "takeover");
  assert.equal(
    p.rules.dispatch(p.get().requests[0].id, [p.get().members[0].id]),
    false,
  );
  assert.equal(p.rules.recruit(p.get().applicants[0].id), false);
  p.day();
  assert.equal(p.get().government!.phase, "stabilizing");
  const first = regionalScores(p.get());
  p.day();
  assert.ok(regionalScores(p.get()).food > first.food);
  p.day();
  assert.equal(p.get().government!.phase, "secured");
  assert.ok(Object.values(regionalScores(p.get())).every((n) => n >= 80));
  assert.equal(p.get().gold, start.gold);
  assert.equal(p.get().eventSystem!.guildXp, start.eventSystem!.guildXp);
  assert.deepEqual(p.get().stories, stories);
  assert.deepEqual(
    p.get().members.map((m) => [m.level, m.levelXp, m.rankXp, m.gold]),
    start.members.map((m) => [m.level, m.levelXp, m.rankXp, m.gold]),
  );
  p.day();
  assert.equal(p.get().government!.phase, "closed");
  assert.ok(
    p
      .get()
      .reports.some(
        (r) => r.title.endsWith("is dissolved") && !r.storyId && !r.chapterId,
      ),
  );
  const ended = structuredClone(p.get());
  assert.equal(p.rules.nextDay(), false);
  assert.equal(p.get().day, ended.day);
  p.rules.reset();
  assert.equal(p.get().government, undefined);
  assert.equal(p.get().day, 1);
});

test("severe unresolved shortages accumulate unrest and restoring underlying needs reduces it", () => {
  const p = player(),
    state = p.get();
  governmentTestScenario(state, "collapse");
  state.world.distress = {};
  for (const supply of Object.values(state.eventSystem!.supplies))
    supply.shortageDays = 0;
  for (let i = 0; i < 35; i++) {
    p.day();
    if (governmentLocked(p.get().government)) break;
  }
  assert.ok(p.get().world.distress!.aurelia > 0);
  assert.ok(p.get().day > COLLAPSE_DAYS);
  assert.ok(Object.values(regionalScores(p.get())).every((n) => n <= 10));
  assert.equal(p.get().government!.phase, "takeover");
  const recovery = player().get();
  recovery.world.distress = { aurelia: 60 };
  advanceRegionalDistress(recovery);
  assert.equal(recovery.world.distress!.aurelia, 52);
});

test("calendar debugging translates warning age without manufacturing critical days", () => {
  const p = player();
  governmentTestScenario(p.get(), "collapse");
  p.day();
  const before = p.get().government!,
    jumped = setDebugCalendar(p.get(), 2, 20);
  assert.equal(jumped.government!.criticalDays, 1);
  assert.equal(
    jumped.government!.lastDay - jumped.day,
    before.lastDay - p.get().day,
  );
  jumped.day++;
  assessGovernmentCollapse(jumped);
  assert.equal(jumped.government!.criticalDays, 2);
});

test("admin fixtures and ending locks persist through SQL; non-admin and stale writes cannot bypass them", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const initial = await createGuildSave(db, "government-save"),
      other = await createGuildSave(db, "other-government");
    assert.equal(
      (
        await updateGuildSave(db, "government-save", 0, [
          "adminGovernmentScenario",
          "collapse",
        ])
      )?.ok,
      false,
    );
    let revision = 0;
    const act = async (
      command: Parameters<typeof updateGuildSave>[3],
      admin = false,
    ) => {
      const result = await updateGuildSave(
        db,
        "government-save",
        revision,
        command,
        { allowDebug: admin },
      );
      assert.ok(result?.ok, result?.notice?.text);
      revision = result.revision;
      return result;
    };
    await act(["adminSetSchedule", false], true);
    const dispatch = await act([
      "dispatch",
      "local-herbs-1",
      [initial.state.members[0].id],
    ]);
    await act(["adminGovernmentScenario", "collapse"], true);
    for (let i = 0; i < 3; i++) await act(["nextDay"]);
    const takeover = await getGuildSave(db, "government-save");
    assert.equal(takeover.state.government!.phase, "takeover");
    assert.deepEqual(
      (await getGuildSave(db, "other-government")).state,
      other.state,
    );
    assert.equal(
      (
        await updateGuildSave(db, "government-save", revision, [
          "purchaseStock",
          "sword",
          1,
        ])
      )?.ok,
      false,
    );
    assert.equal(
      (
        await updateGuildSave(
          db,
          "government-save",
          revision,
          ["adminGovernmentScenario", "recover"],
          { allowDebug: true },
        )
      )?.ok,
      false,
    );
    for (let i = 0; i < 4; i++) await act(["nextDay"]);
    const ended = await getGuildSave(db, "government-save");
    assert.equal(ended.state.government!.phase, "closed");
    assert.equal(
      (
        await updateGuildSave(db, "government-save", dispatch.revision, [
          "nextDay",
        ])
      )?.ok,
      false,
    );
    assert.equal(
      (await updateGuildSave(db, "government-save", revision, ["nextDay"]))?.ok,
      false,
    );
    const [{ id }] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE legacy_token_hash='government-save'",
    );
    const api = await guildResource(db, id, "world", new URLSearchParams());
    assert.ok(api.data.world!.distress);
    await act(["reset"]);
    assert.equal(
      (await getGuildSave(db, "government-save")).state.government!.phase,
      "normal",
    );
  } finally {
    await db.close();
  }
});

test("government commands accept only supported fixtures and bounded certification ranks", () => {
  for (const command of [
    ["adminGovernmentScenario", "collapse"],
    ["adminGovernmentScenario", "recover"],
    ["adminMemberRank", "member", 5],
  ])
    assert.ok(parseGuildMutation({ revision: 0, command }));
  for (const command of [
    ["adminGovernmentScenario", "close"],
    ["adminGovernmentScenario", "collapse", true],
    ["adminMemberRank", "member", 6],
    ["adminMemberRank", "member", 1.5],
  ])
    assert.equal(parseGuildMutation({ revision: 0, command }), null);
  assert.ok(worldLocations.filter((l) => l.initial && l.weights).length >= 3);
});
