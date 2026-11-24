import test from "node:test";
import assert from "node:assert/strict";
import { planJourney, requestTravel, worldRoutes } from "../src/Data/travel";
import { locationById, worldLocations } from "../src/Data/world";
import { routeMapPath } from "../src/Data/mapGeography";
import { createDatabase } from "../src/server/db";
import { createGuildStart } from "../src/server/guild/seed";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";

test("the western villages share a visible land route and do not detour across the bridge", () => {
  const route = worldRoutes.find((r) => r.id === "alderfall-willowmere")!;
  assert.equal(new Set(worldRoutes.map((r) => r.id)).size, worldRoutes.length);
  const fromWillowmere = planJourney("willowmere", "alderfall")!;
  assert.deepEqual(fromWillowmere.path, ["willowmere", "alderfall"]);
  assert.equal(fromWillowmere.distanceKm, 12);
  assert.equal(fromWillowmere.oneWayDays, 1);
  assert.deepEqual(planJourney("alderfall", "willowmere")!.path, [
    "alderfall",
    "willowmere",
  ]);
  assert.ok(
    fromWillowmere.distanceKm < planJourney("aurelia", "alderfall")!.distanceKm,
  );
  assert.equal(
    requestTravel(
      { locationId: "alderfall", workDays: 1 },
      undefined,
      "willowmere",
    )!.durationDays,
    3,
  );
  assert.equal(
    requestTravel({ locationId: "alderfall", workDays: 1 })!.durationDays,
    3,
  );
  // The shorter journey uses the same route that the map draws, entirely on the western bank.
  const points = [route.from, ...(route.mapVia ?? []), route.to].map((point) =>
    typeof point === "string" ? locationById(point)!.position : point,
  );
  assert.ok(points.every(([x]) => x <= 39));
  assert.equal(
    routeMapPath(route),
    points
      .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x * 6.4} ${y * 3.6}`)
      .join(" "),
  );
  const closed = planJourney("willowmere", "alderfall", {
    blockedRouteIds: [route.id],
  })!;
  assert.equal(closed.distanceKm, 28);
  assert.deepEqual(closed.path, [
    "willowmere",
    "bridge",
    "west-road",
    "alderfall",
  ]);
  assert.equal(closed.oneWayDays, 2);
  assert.deepEqual(
    planJourney("willowmere", "alderfall", {
      knownLocationIds: ["willowmere", "alderfall"],
    })!.path,
    fromWillowmere.path,
  );
  assert.equal(
    planJourney("willowmere", "alderfall", {
      knownLocationIds: ["willowmere"],
    }),
    null,
  );
});

test("all capital departures retain their existing distances, including dungeon and locked regions", () => {
  for (const [id, km] of Object.entries({
    alderfall: 20,
    willowmere: 20,
    bridge: 6,
    mistwood: 28,
    "west-road": 8,
    river: 16,
    emberfall: 20,
    silverdeep: 28,
    northwatch: 32,
    eldergrove: 48,
  })) {
    assert.equal(planJourney("aurelia", id)!.distanceKm, km, id);
    assert.equal(planJourney(id, "aurelia")!.distanceKm, km, id);
  }
  const known = worldLocations.filter((p) => p.initial).map((p) => p.id);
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
});

test("loading and advancing an accepted assignment retain its saved objective and return dates", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const seed = createGuildStart(623);
    const member = seed.members[0];
    const request = {
      ...seed.requests[0],
      id: "legacy-travel-snapshot",
      locationId: "alderfall",
      location: "Alderfall",
      duration: 5,
      status: "active" as const,
    };
    seed.requests.push(request);
    Object.assign(member, {
      status: "expedition",
      activity: request.title,
      availableDay: 6,
    });
    seed.expeditions.push({
      id: "saved-journey",
      requestId: request.id,
      memberIds: [member.id],
      departedDay: 1,
      returnDay: 6,
      objectiveDay: 5,
      readiness: 100,
      status: "active",
    });
    const initial = await createGuildSave(db, "route-protection", seed);
    const restored = await getGuildSave(db, "route-protection");
    assert.deepEqual(restored.state.expeditions, initial.state.expeditions);
    assert.equal(
      restored.state.requests.find((r) => r.id === request.id)!.duration,
      5,
    );
    assert.equal(restored.state.members[0].availableDay, 6);
    const next = await updateGuildSave(
      db,
      "route-protection",
      restored.revision,
      ["nextDay"],
    );
    assert.ok(next?.ok);
    assert.deepEqual(next.state.expeditions, initial.state.expeditions);
    assert.equal(next.state.members[0].availableDay, 6);
    assert.equal(
      next.state.requests.find((r) => r.id === request.id)!.duration,
      5,
    );
  } finally {
    await db.close();
  }
});
