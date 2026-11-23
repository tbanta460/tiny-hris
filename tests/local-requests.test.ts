import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import {
  localRequestTemplates,
  isLocalRequest,
  refreshLocalRequests,
} from "../src/Data/localRequests";
import { institutionJob } from "../src/Data/institutions";
import { missionTiming } from "../src/Data/missionTiming";
import { requestTravel } from "../src/Data/travel";
import { canDeploy } from "../src/Data/guildPrototype";
import { locationById } from "../src/Data/world";
import { createDatabase } from "../src/server/db";
import { migrateLocalBoard } from "../src/server/db/localBoardUpgrade";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { guildResource } from "../src/server/guild/resources";

test("the starter board keeps five usable local jobs through normalization, without distant introductory trips", () => {
  const state = normalizeWorld(createGuildStart(7), 7);
  const jobs = state.requests.filter(isLocalRequest);
  assert.equal(jobs.length, 5);
  assert.equal(localRequestTemplates.length, 5);
  assert.ok(
    !state.requests.some((r) =>
      ["visit-alderfall", "visit-willowmere"].includes(r.id),
    ),
  );
  for (const request of jobs) {
    assert.equal(request.status, "open");
    assert.equal(request.rank, "I");
    assert.equal(request.partySize, 1);
    assert.equal(request.locationId, "aurelia");
    assert.equal(request.duration, 1);
    assert.ok(
      locationById("aurelia")!.sites.some((s) => s.id === request.siteId),
    );
    assert.equal(request.encounter, undefined);
    const member = state.members[0];
    for (const tactics of ["offensive", "balanced", "defensive"] as const) {
      const timing = missionTiming([member], request, state.equipment, "safe", {
        tactics,
      });
      assert.equal(timing.oneWayDays, 0);
      assert.equal(timing.durationDays, 1);
      assert.equal(timing.assessment.likelySuccess, true);
    }
  }
  for (const institution of state.institutions) {
    const request = institutionJob(institution, 1);
    assert.equal(requestTravel(request)!.durationDays, 1);
    assert.equal(request.locationId, "aurelia");
  }
});

test("daily refill preserves open and active errands and cannot duplicate or reroll completed jobs on the same day", () => {
  const jobs = refreshLocalRequests([], 1);
  assert.deepEqual(refreshLocalRequests(jobs, 1), jobs);
  assert.deepEqual(refreshLocalRequests(jobs, 50), jobs);
  const mixed = jobs.map((r, i) => ({
    ...r,
    status:
      i === 0
        ? ("completed" as const)
        : i === 1
          ? ("active" as const)
          : r.status,
  }));
  assert.deepEqual(refreshLocalRequests(mixed, 1), mixed);
  const next = refreshLocalRequests(mixed, 2);
  assert.equal(next.length, 6);
  assert.equal(next.at(-1)!.id, "local-herbs-2");
  assert.deepEqual(
    next.find((r) => r.id === mixed[1].id),
    mixed[1],
  );
  assert.deepEqual(refreshLocalRequests(next, 2), next);
});

test("five dispatched errands return ready on the next day, pay once, and refill through the scoped Request Board API", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const initial = await createGuildSave(db, "local-loop");
    let revision = initial.revision,
      current = initial.state;
    const act = async (command: Parameters<typeof updateGuildSave>[3]) => {
      const result = await updateGuildSave(db, "local-loop", revision, command);
      assert.ok(result?.ok, result?.notice?.text);
      revision = result.revision;
      current = result.state;
      return result;
    };
    // Pause scheduling through the authorized test admin path.
    const paused = await updateGuildSave(
      db,
      "local-loop",
      revision,
      ["adminSetSchedule", false],
      { allowDebug: true },
    );
    assert.ok(paused?.ok);
    revision = paused.revision;
    current = paused.state;
    const jobs = current.requests.filter(isLocalRequest),
      ids = current.members.slice(0, 5).map((m) => m.id);
    const expectedIncome = jobs.reduce(
      (sum, r) => sum + r.reward - Math.floor(r.reward * 0.3),
      0,
    );
    for (const [i, request] of jobs.entries())
      await act(["dispatch", request.id, [ids[i]]]);
    assert.equal(
      current.members.filter((m) => m.status === "expedition").length,
      5,
    );
    assert.ok(
      current.expeditions.every(
        (e) => e.returnDay === 2 && e.objectiveDay === 2,
      ),
    );
    const before = current.gold;
    await act(["nextDay"]);
    assert.equal(current.day, 2);
    assert.equal(current.gold, before + expectedIncome - 108);
    assert.ok(
      current.expeditions.every(
        (e) => e.status === "completed" && e.outcome === "success",
      ),
    );
    assert.ok(
      ids.every((id) => canDeploy(current.members.find((m) => m.id === id)!)),
    );
    assert.equal(
      current.requests.filter(
        (r) => isLocalRequest(r) && r.status === "completed",
      ).length,
      5,
    );
    assert.equal(
      current.requests.filter((r) => isLocalRequest(r) && r.status === "open")
        .length,
      5,
    );
    const api = await guildResource(
      db,
      (
        await db.query<{ id: string }>(
          "SELECT id FROM guilds WHERE legacy_token_hash='local-loop'",
        )
      )[0].id,
      "requests",
      new URLSearchParams({ status: "open" }),
    );
    assert.equal(api.data.requests!.filter(isLocalRequest).length, 5);
    const gold = current.gold;
    await act(["nextDay"]);
    assert.equal(current.gold, gold - 108);
    assert.equal(
      current.requests.filter((r) => isLocalRequest(r) && r.status === "open")
        .length,
      5,
    );
    assert.deepEqual((await getGuildSave(db, "local-loop")).state, current);
  } finally {
    await db.close();
  }
});

test("request-only upgrade replaces unaccepted trips, preserves active journeys and all non-board progress, and is idempotent", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const seed = createGuildStart(4),
      base = seed.requests[0];
    seed.requests = [
      {
        ...base,
        id: "visit-alderfall",
        location: "Alderfall",
        locationId: "alderfall",
        duration: 3,
      },
      {
        ...base,
        id: "visit-willowmere",
        location: "Willowmere",
        locationId: "willowmere",
        duration: 3,
      },
    ];
    const initial = await createGuildSave(db, "old-local-board", seed);
    const sent = await updateGuildSave(
      db,
      "old-local-board",
      initial.revision,
      ["dispatch", "visit-alderfall", [initial.state.members[0].id]],
    );
    assert.ok(sent?.ok);
    const before = await getGuildSave(db, "old-local-board");
    await db.transaction(migrateLocalBoard);
    const after = await getGuildSave(db, "old-local-board");
    const { requests: _a, ...beforeProgress } = before.state;
    const { requests: _b, ...afterProgress } = after.state;
    assert.deepEqual(afterProgress, beforeProgress);
    assert.equal(after.revision, before.revision);
    assert.deepEqual(
      after.state.requests.find((r) => r.id === "visit-alderfall"),
      before.state.requests.find((r) => r.id === "visit-alderfall"),
    );
    assert.equal(
      after.state.requests.find((r) => r.id === "visit-willowmere")!.status,
      "expired",
    );
    assert.equal(
      after.state.requests.filter(
        (r) => isLocalRequest(r) && r.status === "open",
      ).length,
      5,
    );
    await db.transaction(migrateLocalBoard);
    assert.deepEqual(await getGuildSave(db, "old-local-board"), after);
    let revision = after.revision;
    let latest = after;
    while (latest.state.day < sent.state.expeditions[0].returnDay) {
      const result = await updateGuildSave(db, "old-local-board", revision++, [
        "nextDay",
      ]);
      assert.ok(result?.ok);
      latest = result;
    }
    assert.equal(latest.state.expeditions[0].status, "completed");
  } finally {
    await db.close();
  }
});
