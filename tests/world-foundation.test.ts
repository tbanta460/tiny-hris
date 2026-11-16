import { createGuildPrototype } from "../src/server/guild/seed";
import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { GuildCommand } from "../src/server/guild/commands";
import { localScores, regionalScores, worldLocations } from "../src/Data/world";
import { monsterById } from "../src/Data/monsters";

test("remains from victories create work, delayed bodies affect health, and cleanup clears its own source", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "remains", createGuildPrototype());
    let revision = 0;
    const act = async (command: GuildCommand) => {
      const result = await updateGuildSave(db, "remains", revision, command);
      assert.ok(result?.ok, result?.notice?.text);
      revision = result.revision;
      return result.state;
    };
    await act(["dispatch", "alderfall-fields", ["elara", "rowan"]]);
    await act(["nextDay"]);
    const won = await act(["nextDay"]);
    assert.ok(
      won.world.remains.some(
        (entry) => entry.id === "remains-alderfall-fields",
      ),
    );
    assert.equal(
      won.requests.filter(
        (request) => request.id === "cleanup-alderfall-fields",
      ).length,
      1,
    );
    await act(["nextDay"]);
    await act(["nextDay"]);
    const rot = await act(["nextDay"]);
    assert.ok(
      rot.world.incidents.some(
        (entry) =>
          entry.source === "remains-alderfall-fields" &&
          entry.resolvedDay === undefined,
      ),
    );
    await act(["dispatch", "cleanup-alderfall-fields", ["theo"]]);
    const clean = await act(["nextDay"]);
    assert.ok(
      clean.world.incidents.every(
        (entry) =>
          entry.source !== "remains-alderfall-fields" ||
          entry.resolvedDay !== undefined,
      ),
    );
    assert.equal(
      clean.world.remains.find(
        (entry) => entry.id === "remains-alderfall-fields",
      )!.handledDay,
      24,
    );
    assert.equal(monsterById("spore-moth")!.remains, "crystal");
    await act(["dispatch", "mistwood-spores", ["mira"]]);
    const crystals = await act(["nextDay"]);
    assert.ok(
      crystals.world.remains.some((entry) => entry.monsterId === "spore-moth"),
    );
    assert.ok(
      crystals.requests.some(
        (request) => request.id === "cleanup-mistwood-spores",
      ),
    );

    const beforeSide = regionalScores(crystals);
    const side = await act(["playStory", "rowan"]);
    assert.deepEqual(regionalScores(side), beforeSide);
    assert.equal(side.stories.rowan!.chapter, 0);
    const courier = await act(["nextStory", "rowan"]);
    assert.deepEqual(regionalScores(courier), beforeSide);
    assert.ok(
      courier.requests.some((request) => request.id === "rowan-letter"),
    );

    const old = structuredClone(courier);
    delete (old as Partial<typeof old>).world;
    delete (old as Partial<typeof old>).stories;
    await db.query(
      'UPDATE "GuildSaves" SET "state" = $1::jsonb WHERE "tokenHash" = $2',
      [JSON.stringify(old), "remains"],
    );
    const upgraded = (await getGuildSave(db, "remains")).state;
    assert.equal(upgraded.day, old.day);
    assert.equal(upgraded.gold, old.gold);
    assert.equal(upgraded.world.serviceAreas.length, 3);
    assert.ok(localScores(upgraded, "aurelia"));
    assert.equal(
      worldLocations.filter(
        (entry) =>
          entry.initial &&
          (entry.kind === "capital" || entry.kind === "village"),
      ).length,
      3,
    );
  } finally {
    await db.close();
  }
});
