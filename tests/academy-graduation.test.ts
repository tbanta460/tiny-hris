import assert from "node:assert/strict";
import test from "node:test";
import {
  generateGraduates,
  graduationPeriod,
  nextCalendarDate,
} from "../src/Data/academyGraduation";
import {
  createGuildStart,
  createGuildPrototype,
} from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { setDebugCalendar } from "../src/server/guild/debugCalendar";
import { recommendationAvailable } from "../src/server/guild/academyGraduation";
import { guildRules } from "../src/server/guild/rules";
import { triggerMonsterAttack } from "../src/server/guild/monsterAttack";
import { triggerEpidemic } from "../src/server/guild/epidemic";
import { parseGuildMutation } from "../src/server/guild/commands";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { memberTechniques } from "../src/Data/memberSkills";
import { equipmentOwner } from "../src/Data/equipment";
import type { GuildNotice } from "../src/Types/guild";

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
    get: () => state,
    rules,
    go: (season: number, day: number) => {
      state = {
        ...normalizeWorld(setDebugCalendar(state, season, day), seed),
        notice: null,
      };
      return state;
    },
    day: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, seed), notice: state.notice };
      return state;
    },
  };
}
const offers = (state: ReturnType<typeof createGuildStart>) =>
  state.applicants.filter((applicant) => !!applicant.recommendation);

test("graduation is available for exactly ten days, ending after Winter 5", () => {
  assert.equal(graduationPeriod(85).active, false);
  for (let day = 86; day <= 95; day++) {
    assert.equal(graduationPeriod(day).active, true);
    assert.equal(graduationPeriod(day).remaining, 96 - day);
  }
  assert.equal(graduationPeriod(96).active, false);
  const p = player();
  p.go(2, 25);
  assert.equal(offers(p.get()).length, 0);
  p.day();
  assert.equal(p.get().day, 86);
  assert.equal(offers(p.get()).length, 3);
  while (p.get().day < 95) p.day();
  assert.equal(offers(p.get()).length, 3);
  const candidate = offers(p.get())[0];
  p.day();
  assert.equal(p.get().day, 96);
  assert.equal(offers(p.get()).length, 0);
  assert.equal(recommendationAvailable(p.get(), candidate), false);
  assert.equal(p.rules.recruit(candidate.id), false);
});

test("graduates are stable on reload and relation changes after publication never reroll the cohort", () => {
  const p = player();
  p.go(2, 26);
  const snapshot = structuredClone(offers(p.get()));
  const cohort = structuredClone(
    p.get().academyGraduation!.cohorts["solmere-1"],
  );
  p.get().institutions[0].relationship = 0;
  const reloaded = normalizeWorld(p.get(), 77);
  assert.deepEqual(offers(reloaded), snapshot);
  assert.deepEqual(reloaded.academyGraduation!.cohorts["solmere-1"], cohort);
  p.day();
  assert.deepEqual(offers(p.get()), snapshot);
  assert.deepEqual(
    setDebugCalendar(p.get(), 2, 27).eventSystem,
    p.get().eventSystem,
  );
});

test("better relations improve quality probabilities and genuine attributes without granting ranks", () => {
  const academy = createGuildStart().institutions[0];
  const score = { ordinary: 0, promising: 1, excellent: 2 };
  let low = 0,
    high = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const weak = generateGraduates({ ...academy, relationship: 0 }, 1, seed);
    const strong = generateGraduates(
      { ...academy, relationship: 100 },
      1,
      seed,
    );
    weak.forEach((applicant, index) => {
      low += score[applicant.recommendation!.quality];
      high += score[strong[index].recommendation!.quality];
      assert.ok(
        score[strong[index].recommendation!.quality] >=
          score[applicant.recommendation!.quality],
      );
    });
    for (const applicant of strong) {
      assert.equal(applicant.member.rank, 1);
      assert.equal(applicant.member.rankXp, applicant.member.trainingRankXp);
      assert.ok(
        applicant.member.skills.every((skill) => !!memberTechniques[skill]),
      );
      assert.ok(
        Object.values(applicant.member.attributes).every(
          (value) => value >= 20 && value <= 88,
        ),
      );
      assert.ok(applicant.fee >= 120 && applicant.fee <= 500);
    }
  }
  assert.ok(high > low * 3);
});

test("recruitment spends real guild money, grants owned starting gear, and survives offer expiry", () => {
  const p = player();
  p.go(2, 26);
  const candidate = offers(p.get())[0];
  const gold = p.get().gold;
  assert.equal(p.rules.recruit(candidate.id), true);
  assert.equal(p.get().gold, gold - candidate.fee);
  assert.ok(
    p
      .get()
      .equipment.some(
        (item) =>
          equipmentOwner(item) === candidate.member.id &&
          item.holderId === candidate.member.id,
      ),
  );
  const after = p.get().gold;
  assert.equal(p.rules.recruit(candidate.id), false);
  assert.equal(p.get().gold, after);
  assert.equal(offers(normalizeWorld(p.get(), 77)).length, 2);
  p.go(3, 6);
  assert.equal(offers(p.get()).length, 0);
  assert.ok(
    p.get().members.some((member) => member.id === candidate.member.id),
  );
});

test("full guilds and insufficient funds cannot consume a recommendation", () => {
  const p = player();
  p.go(2, 26);
  const candidate = offers(p.get())[0];
  p.get().capacity = p.get().members.length;
  assert.equal(p.rules.recruit(candidate.id), false);
  p.get().capacity = 10;
  p.get().gold = 0;
  assert.equal(p.rules.recruit(candidate.id), false);
  assert.equal(offers(p.get()).length, 3);
  assert.equal(p.get().members.length, 6);
});

test("new annual cohorts have unique identities and old ones stay cached without returning as applicants", () => {
  const p = player();
  p.go(2, 26);
  const first = offers(p.get()).map((applicant) => applicant.id);
  p.go(3, 6);
  assert.equal(offers(p.get()).length, 0);
  p.go(2, 26);
  assert.equal(p.get().day, 206);
  assert.ok(
    offers(p.get()).every(
      (applicant) =>
        applicant.recommendation!.year === 2 && !first.includes(applicant.id),
    ),
  );
  assert.ok(p.get().academyGraduation!.cohorts["solmere-1"]);
  assert.ok(p.get().academyGraduation!.cohorts["solmere-2"]);
});

test("advance notice appears once, and legacy academic applicants become ordinary applicants without deletion", () => {
  const p = player();
  p.go(2, 21);
  const count = p
    .get()
    .reports.filter(
      (report) => report.id === "graduation-notice-solmere-1",
    ).length;
  assert.equal(count, 1);
  p.day();
  assert.equal(
    p
      .get()
      .reports.filter((report) => report.id === "graduation-notice-solmere-1")
      .length,
    1,
  );
  const old = createGuildPrototype();
  const before = old.applicants.length;
  const migrated = normalizeWorld(old, 3);
  assert.equal(migrated.applicants.length, before);
  assert.equal(
    migrated.applicants.find((applicant) => applicant.id === "app-oren")!
      .source,
    "Open applications",
  );
});

test("admin calendar keeps remaining journey and education times without ticking costs, conditions or rewards", () => {
  const p = player();
  p.get().gold = 10000;
  p.get().requests.push({
    ...p.get().requests.find((r) => r.id === "local-herbs-1")!,
    id: "calendar-journey",
    location: "Willowmere",
    locationId: "willowmere",
    duration: 3,
  });
  assert.equal(p.rules.dispatch("calendar-journey", ["elara"]), true);
  assert.equal(
    p.rules.schedule("rowan", "solmere", {
      program: "intensive",
      attributes: ["strength"],
    }),
    true,
  );
  assert.equal(p.rules.schedule("kael", "whitehaven"), true);
  const before = structuredClone(p.get());
  const jumped = p.go(2, 26);
  const delta = jumped.day - before.day;
  assert.equal(jumped.gold, before.gold);
  assert.equal(jumped.eventSystem!.guildXp, before.eventSystem!.guildXp);
  assert.equal(
    jumped.expeditions[0].returnDay - jumped.day,
    before.expeditions[0].returnDay - before.day,
  );
  for (const id of ["rowan", "kael"]) {
    const a = jumped.members.find((member) => member.id === id)!;
    const b = before.members.find((member) => member.id === id)!;
    assert.equal(a.availableDay! - jumped.day, b.availableDay! - before.day);
    assert.equal(a.health, b.health);
    assert.equal(a.fatigue, b.fatigue);
  }
  assert.equal(
    jumped.members.find((member) => member.id === "rowan")!.training!
      .startedDay,
    before.members.find((member) => member.id === "rowan")!.training!
      .startedDay + delta,
  );
  assert.ok(
    jumped.eventSystem!.schedule.every(
      (entry) => entry.plannedDay > jumped.day,
    ),
  );
  assert.ok(
    jumped.epidemics!.schedule.every((entry) => entry.plannedDay > jumped.day),
  );
  p.day();
  assert.equal(p.get().day, 87);
  assert.equal(p.get().gold, jumped.gold - 108);
});

test("active assaults, pollution and cleanup timers retain their age when changing seasons", () => {
  const p = player();
  triggerMonsterAttack(p.get(), "alderfall", "west-fields", "low", true);
  triggerEpidemic(p.get(), "willowmere", "low", true);
  const before = structuredClone(p.get());
  const after = p.go(2, 26);
  assert.equal(
    after.eventSystem!.attacks[0].nextSpreadDay - after.day,
    before.eventSystem!.attacks[0].nextSpreadDay - before.day,
  );
  assert.equal(
    after.epidemics!.outbreaks[0].contamination,
    before.epidemics!.outbreaks[0].contamination,
  );
  assert.equal(
    after.epidemics!.outbreaks[0].illness,
    before.epidemics!.outbreaks[0].illness,
  );
  assert.equal(after.epidemics!.lastDay, after.day);
  assert.deepEqual(after.eventSystem!.supplies, before.eventSystem!.supplies);
  assert.deepEqual(after.eventSystem!.sites, before.eventSystem!.sites);
});

test("admin date validation and next occurrence semantics are bounded", () => {
  assert.equal(nextCalendarDate(96, 2, 26), 206);
  assert.equal(nextCalendarDate(86, 2, 26), 86);
  for (const args of [
    [-1, 1],
    [4, 1],
    [2, 0],
    [2, 31],
    [2, 1.5],
    ["2", 26],
    [2, "26"],
  ])
    assert.equal(
      parseGuildMutation({
        revision: 0,
        command: ["adminSetCalendar", ...args],
      }),
      null,
    );
  assert.ok(
    parseGuildMutation({ revision: 0, command: ["adminSetCalendar", 2, 26] }),
  );
});

test("published offers, rejections, paid recruitment and debug authorization persist transactionally", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "graduates");
    const denied = await updateGuildSave(db, "graduates", 0, [
      "adminSetCalendar",
      2,
      26,
    ]);
    assert.equal(denied!.ok, false);
    assert.equal((await getGuildSave(db, "graduates")).state.day, 1);
    const open = await updateGuildSave(
      db,
      "graduates",
      0,
      ["adminSetCalendar", 2, 26],
      { allowDebug: true },
    );
    assert.ok(open!.ok);
    const candidates = structuredClone(offers(open!.state));
    assert.deepEqual(
      offers((await getGuildSave(db, "graduates")).state),
      candidates,
    );
    const picked = await updateGuildSave(db, "graduates", 1, [
      "recruit",
      candidates[0].id,
    ]);
    assert.ok(picked!.ok);
    const stale = await updateGuildSave(db, "graduates", 1, [
      "recruit",
      candidates[0].id,
    ]);
    assert.ok(stale && !stale.ok && "conflict" in stale);
    const closed = await updateGuildSave(
      db,
      "graduates",
      2,
      ["adminSetCalendar", 3, 6],
      { allowDebug: true },
    );
    assert.ok(closed!.ok);
    assert.equal(offers(closed!.state).length, 0);
    const expired = await updateGuildSave(db, "graduates", 3, [
      "recruit",
      candidates[1].id,
    ]);
    assert.equal(expired!.ok, false);
    assert.ok(
      closed!.state.members.some(
        (member) => member.id === candidates[0].member.id,
      ),
    );
    const reset = await updateGuildSave(db, "graduates", 3, ["reset"]);
    assert.ok(reset!.ok);
    assert.equal(
      Object.keys(reset!.state.academyGraduation!.cohorts).length,
      0,
    );
  } finally {
    await db.close();
  }
});
