import { createGuildPrototype } from "../src/server/guild/seed";
import assert from "node:assert/strict";
import test from "node:test";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { GuildCommand } from "../src/server/guild/commands";
import { localScores, regionalScores } from "../src/Data/world";

test("guild event paths stay isolated, and story chapters apply effects exactly once", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const early = await createGuildSave(db, "early", createGuildPrototype());
    await createGuildSave(db, "late", createGuildPrototype());
    await createGuildSave(db, "defense", createGuildPrototype());
    const player = (id: string) => {
      let revision = 0;
      return async (command: GuildCommand) => {
        const result = await updateGuildSave(db, id, revision, command);
        assert.ok(result?.ok, result?.notice?.text);
        revision = result.revision;
        return result.state;
      };
    };
    const protect = player("early");
    const neglect = player("late");
    const defend = player("defense");
    const before = regionalScores(early.state);
    const started = await protect(["playStory", "main"]);
    assert.deepEqual(regionalScores(started), before);
    assert.equal(started.day, 18);
    await protect(["dispatch", "alderfall-fields", ["elara", "rowan"]]);
    await protect(["nextDay"]);
    const intercepted = await protect(["nextDay"]);
    assert.equal(intercepted.westernArc.phase, "resolved");
    assert.ok(
      intercepted.requests.some(
        (request) => request.id === "alderfall-replant",
      ),
    );
    const localBefore = localScores(intercepted, "alderfall")!;
    const globalBefore = regionalScores(intercepted);
    const attack = await protect(["nextStory", "main"]);
    assert.equal(attack.day, 20);
    assert.equal(
      localBefore.safety - localScores(attack, "alderfall")!.safety,
      18,
    );
    assert.equal(
      Math.round((globalBefore.safety - regionalScores(attack).safety) * 10),
      18,
    );
    assert.equal(
      localScores(attack, "aurelia")!.safety,
      localScores(intercepted, "aurelia")!.safety,
    );
    const poison = await protect(["nextStory", "main"]);
    assert.equal(
      poison.world.incidents.filter(
        (entry) => entry.source === "main-chapter-2",
      ).length,
      2,
    );
    assert.equal(poison.world.remains.length >= 1, true);
    const revealed = await protect(["nextStory", "main"]);
    assert.equal(revealed.world.discovered.eldergrove, 20);
    assert.equal(revealed.world.serviceAreas.includes("eldergrove"), false);
    assert.deepEqual(regionalScores(revealed), regionalScores(poison));
    const stale = await updateGuildSave(db, "early", 0, ["nextStory", "main"]);
    assert.ok(stale && !stale.ok && "conflict" in stale);
    assert.equal(
      (await getGuildSave(db, "early")).state.world.incidents.length,
      revealed.world.incidents.length,
    );
    const covered = await protect(["coverLocation", "eldergrove"]);
    assert.equal(
      covered.world.serviceAreas.filter((id) => id === "eldergrove").length,
      1,
    );

    await neglect(["nextDay"]);
    await neglect(["nextDay"]);
    const polluted = await neglect(["nextDay"]);
    assert.equal(polluted.westernArc.riverDay, 21);
    const worsened = await neglect(["nextDay"]);
    assert.equal(worsened.westernArc.outbreakDay, 19);
    assert.equal(worsened.westernArc.outbreakLinked, true);
    assert.equal(
      worsened.requests.filter((request) => request.id === "west-outbreak")
        .length,
      1,
    );
    assert.equal(
      worsened.reports.some((entry) => entry.storyId),
      false,
    );
    let recovered = worsened;
    for (let day = 23; day <= 26; day++) recovered = await neglect(["nextDay"]);
    assert.equal(recovered.westernArc.phase, "resolved");
    assert.equal(recovered.westernArc.outbreakDay, null);
    await defend(["nextDay"]);
    await defend(["nextDay"]);
    await defend(["dispatch", "west-gate", ["elara", "rowan"]]);
    const held = await defend(["nextDay"]);
    assert.equal(held.westernArc.riverDay, null);
    assert.equal(held.westernArc.outbreakLinked, false);
    assert.equal((await getGuildSave(db, "late")).state.day, 26);
  } finally {
    await db.close();
  }
});
