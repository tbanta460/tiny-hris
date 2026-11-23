import { normalizeWorld } from "../src/server/guild/world";
import { seedFromString } from "../src/Data/monsterAttack";
import test from "node:test";
import assert from "node:assert/strict";
import { calendarAt } from "../src/Data/calendar";
import { planJourney, requestTravel, worldRoutes } from "../src/Data/travel";
import { worldLocations, localScores } from "../src/Data/world";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { createGuildPrototype } from "../src/server/guild/seed";
import type { GuildCommand } from "../src/server/guild/commands";

test("four 30-day seasons roll into the next year without changing absolute expedition days", () => {
  for (const [day, season, localDay, year] of [
    [1, "spring", 1, 1],
    [30, "spring", 30, 1],
    [31, "summer", 1, 1],
    [60, "summer", 30, 1],
    [61, "autumn", 1, 1],
    [91, "winter", 1, 1],
    [120, "winter", 30, 1],
    [121, "spring", 1, 2],
  ] as const) {
    const date = calendarAt(day);
    assert.equal(date.absoluteDay, day);
    assert.equal(date.season.id, season);
    assert.equal(date.dayOfSeason, localDay);
    assert.equal(date.year, year);
  }
});

test("journeys use actual route sums, support settlement origins and keep unknown locations hidden", () => {
  const ids = new Set(worldLocations.map((place) => place.id));
  for (const route of worldRoutes) {
    assert.ok(ids.has(route.from) && ids.has(route.to));
    assert.ok(route.distanceKm > 0);
  }
  const alderfall = planJourney("aurelia", "alderfall")!;
  assert.deepEqual(alderfall.path, [
    "aurelia",
    "bridge",
    "west-road",
    "alderfall",
  ]);
  assert.equal(alderfall.distanceKm, 20);
  assert.equal(alderfall.oneWayDays, 1);
  assert.equal(alderfall.roundTripDays, 2);
  assert.equal(planJourney("alderfall", "aurelia")!.distanceKm, 20);
  assert.equal(planJourney("alderfall", "willowmere")!.distanceKm, 28);
  assert.equal(planJourney("aurelia", "willowmere")!.distanceKm, 20);
  assert.equal(planJourney("aurelia", "river")!.distanceKm, 16);
  assert.equal(planJourney("aurelia", "west-road")!.distanceKm, 8);
  assert.equal(planJourney("aurelia", "aurelia")!.roundTripDays, 0);
  assert.equal(planJourney("aurelia", "missing"), null);
  const known = worldLocations
    .filter((place) => place.initial)
    .map((place) => place.id);
  assert.equal(
    planJourney("aurelia", "eldergrove", { knownLocationIds: known }),
    null,
  );
  assert.equal(
    planJourney("aurelia", "willowmere", {
      blockedRouteIds: ["aurelia-bridge"],
    }),
    null,
  );
  assert.equal(
    planJourney("aurelia", "emberfall", {
      blockedRouteIds: ["aurelia-emberfall"],
    }),
    null,
  );
  assert.equal(
    requestTravel({ locationId: "alderfall", workDays: 1 })!.durationDays,
    3,
  );
  assert.equal(
    requestTravel({ locationId: "alderfall", workDays: 2 })!.durationDays,
    4,
  );
  // A different departure settlement must use its own route, including return
  // travel and the time spent on the assignment.
  assert.equal(
    requestTravel(
      { locationId: "willowmere", workDays: 2 },
      known,
      "alderfall",
    )!.durationDays,
    6,
  );
  assert.equal(
    requestTravel(
      { locationId: "eldergrove", workDays: 1 },
      known,
      "alderfall",
    ),
    null,
  );
});

test("fresh starts, route-based returns, season changes and session-scoped reset persist", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const { createGuildStart } = await import("../src/server/guild/seed");
    const seed = createGuildStart();
    seed.requests.push({
      ...seed.requests[0],
      id: "visit-route-test-alderfall",
      locationId: "alderfall",
      location: "Alderfall",
      duration: 3,
    });
    const initial = await createGuildSave(db, "calendar", seed);
    const other = await createGuildSave(db, "other");
    assert.equal(initial.state.day, 1);
    assert.equal(initial.state.simulationMode, "foundation");
    assert.equal(initial.state.world.incidents.length, 0);
    assert.equal(initial.state.expeditions.length, 0);
    assert.equal(
      initial.state.members.every((member) => member.status === "ready"),
      true,
    );
    assert.equal(localScores(initial.state, "willowmere")!.access, 96);
    let revision = initial.revision;
    const act = async (command: GuildCommand) => {
      const result = await updateGuildSave(db, "calendar", revision, command, {
        allowDebug: true,
      });
      assert.ok(result?.ok, result?.notice?.text);
      revision = result.revision;
      return result.state;
    };
    await act(["adminSetSchedule", false]);
    const sent = await act([
      "dispatch",
      "visit-route-test-alderfall",
      ["elara"],
    ]);
    assert.equal(sent.expeditions[0].returnDay, 4);
    assert.equal((await act(["nextDay"])).expeditions[0].status, "active");
    assert.equal((await act(["nextDay"])).expeditions[0].status, "active");
    assert.equal((await act(["nextDay"])).expeditions[0].status, "completed");
    for (let day = 5; day <= 121; day++) await act(["nextDay"]);
    const advanced = (await getGuildSave(db, "calendar")).state;
    assert.equal(calendarAt(advanced.day).year, 2);
    assert.equal(
      advanced.reports.filter((report) => report.id.startsWith("season-"))
        .length,
      4,
    );
    assert.equal(
      advanced.requests.some(
        (request) =>
          request.id === "mistwood-spores" || request.id.startsWith("patrol-"),
      ),
      false,
    );
    assert.equal(advanced.community.grainDays, 13);
    assert.equal(advanced.world.incidents.length, 0);
    await act(["rename", "Percobaan"]);
    await act(["adminAttack", "alderfall", "west-fields", "low"]);
    const beforeReset = revision;
    const reset = await act(["reset"]);
    assert.equal(revision, beforeReset + 1);
    const expectedReset = normalizeWorld(
      createGuildStart(),
      seedFromString("calendar"),
    );
    assert.deepEqual(reset, expectedReset);
    assert.deepEqual((await getGuildSave(db, "calendar")).state, expectedReset);
    assert.deepEqual((await getGuildSave(db, "other")).state, other.state);
    const stale = await updateGuildSave(db, "calendar", beforeReset, [
      "nextDay",
    ]);
    assert.equal(stale?.ok, false);
    assert.equal(stale?.state.day, 1);
    const legacy = await createGuildSave(
      db,
      "legacy-calendar",
      createGuildPrototype(),
    );
    assert.equal(legacy.state.day, 18);
    const legacyReset = await updateGuildSave(
      db,
      "legacy-calendar",
      legacy.revision,
      ["reset"],
    );
    assert.equal(legacyReset?.state.day, 1);
    assert.equal(legacyReset?.state.simulationMode, "foundation");
  } finally {
    await db.close();
  }
});

test("whole-day travel preserves legacy work and settlement count", () => {
  assert.equal(planJourney("aurelia", "mistwood")!.oneWayDays, 2);
  assert.equal(planJourney("aurelia", "eldergrove")!.oneWayDays, 3);
  assert.equal(
    requestTravel({ locationId: "alderfall", workHours: 4 })!.durationDays,
    3,
  );
  assert.equal(
    requestTravel({ locationId: "aurelia", workDays: 1 })!.durationDays,
    1,
  );
  assert.equal(
    worldLocations.filter((place) => place.initial && place.population).length,
    3,
  );
});
