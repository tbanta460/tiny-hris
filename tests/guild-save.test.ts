import assert from "node:assert/strict";
import test from "node:test";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { GuildCommand } from "../src/server/guild/commands";

test("guild saves resolve the arc from player actions and keep chapter effects separate", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const early = await createGuildSave(db, "early");
    const late = await createGuildSave(db, "late");
    const defense = await createGuildSave(db, "defense");
    const makePlayer =
      (id: string, revision: number) => async (command: GuildCommand) => {
        const result = await updateGuildSave(db, id, revision, command);
        assert.ok(result?.ok, result?.notice?.text);
        revision = result.revision;
        return result.state;
      };
    const protect = makePlayer("early", early.revision);
    const neglect = makePlayer("late", late.revision);
    const defend = makePlayer("defense", defense.revision);

    const denied = await updateGuildSave(db, "early", early.revision, [
      "dispatch",
      "story-1",
      ["elara", "rowan", "theo"],
    ]);
    assert.equal(denied?.ok, false);
    const started = await protect(["startChapter", "story-1"]);
    assert.equal(started.community.grainDays, early.state.community.grainDays);
    assert.equal(started.day, early.state.day);
    await protect(["dispatch", "alderfall-fields", ["elara", "rowan"]]);
    const chapter = await protect(["nextDay"]);
    assert.equal(chapter.community.grainDays, 3);
    const storyReport = chapter.reports.find(
      (entry) => entry.chapterId === "story-1",
    );
    assert.ok(storyReport);
    assert.equal(storyReport.areas, undefined);
    const intercepted = await protect(["nextDay"]);
    assert.equal(intercepted.westernArc.phase, "resolved");
    assert.equal(
      intercepted.reports.filter((entry) => entry.chapterId === "story-1")
        .length,
      1,
    );
    assert.ok(
      intercepted.requests.some(
        (request) => request.id === "alderfall-replant",
      ),
    );

    await neglect(["nextDay"]);
    await neglect(["nextDay"]);
    const polluted = await neglect(["nextDay"]);
    assert.equal(polluted.westernArc.riverDay, 21);
    assert.equal(polluted.westernArc.outbreakDay, 19);
    const worsened = await neglect(["nextDay"]);
    assert.equal(worsened.westernArc.outbreakDay, 19);
    assert.equal(worsened.westernArc.outbreakLinked, true);
    assert.equal(
      worsened.requests.filter((request) => request.id === "west-outbreak")
        .length,
      1,
    );
    assert.ok(
      worsened.reports.some(
        (entry) =>
          entry.id === "west-outbreak-worse" && entry.arcId === "western-river",
      ),
    );
    assert.equal(
      worsened.reports.some((entry) => entry.chapterId),
      false,
    );
    let recovery = worsened;
    for (let day = 23; day <= 26; day++) recovery = await neglect(["nextDay"]);
    assert.equal(recovery.westernArc.phase, "resolved");
    assert.equal(recovery.westernArc.outbreakDay, null);
    assert.ok(
      recovery.reports.some((entry) => entry.id === "west-gate-secured"),
    );

    await defend(["nextDay"]);
    await defend(["nextDay"]);
    await defend(["dispatch", "west-gate", ["elara", "rowan"]]);
    const held = await defend(["nextDay"]);
    assert.equal(held.westernArc.riverDay, null);
    assert.equal(held.westernArc.outbreakDay, 19);
    assert.equal(held.westernArc.outbreakLinked, false);

    const stale = await updateGuildSave(db, "early", early.revision, [
      "nextDay",
    ]);
    assert.ok(stale && !stale.ok && "conflict" in stale);
    assert.equal((await getGuildSave(db, "early")).state.day, 20);
    assert.equal((await getGuildSave(db, "late")).state.day, 26);
  } finally {
    await db.close();
  }
});
