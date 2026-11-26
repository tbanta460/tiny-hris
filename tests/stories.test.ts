import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { createDatabase } from "../src/server/db";
import { authenticate, sessionCookie } from "../src/server/auth";
import { handleGuildApi } from "../src/server/api";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { advanceNarrative } from "../src/server/guild/narratives";
import { getGuildSave } from "../src/server/guild/save";
import { guildRules } from "../src/server/guild/rules";
import type { GuildNotice } from "../src/Types/guild";
import { caelChapters } from "../src/Data/stories/cael";
import { publishedStories } from "../src/Data/story";

test("Cael opens once without advancing the day or changing gameplay; next day does not start it", () => {
  const state = normalizeWorld(createGuildStart(12), 12);
  assert.equal(state.stories.cael, undefined);
  let ticking = {
    ...structuredClone(state),
    notice: null as GuildNotice | null,
  };
  guildRules(
    () => ticking,
    (patch) => {
      ticking = { ...ticking, ...patch };
    },
  ).nextDay();
  assert.equal(ticking.stories.cael, undefined);
  assert.equal(advanceNarrative(state, "cael", false), null);
  const next = advanceNarrative(state, "cael", true)!;
  assert.ok(next.stories.cael);
  assert.deepEqual(next.stories.cael, {
    chapter: 0,
    startedDay: state.day,
    complete: false,
  });
  assert.deepEqual({ ...next, stories: state.stories }, state);
  assert.equal(advanceNarrative(next, "cael", true), null);
  let continued = next;
  for (let index = 1; index < caelChapters.length; index++) {
    continued = advanceNarrative(continued, "cael", false)!;
    assert.equal(continued.stories.cael?.chapter, index);
    assert.equal(
      continued.stories.cael?.complete,
      index === caelChapters.length - 1,
    );
    assert.deepEqual({ ...continued, stories: state.stories }, state);
  }
  assert.equal(advanceNarrative(continued, "cael", false), null);
  // Previous releases marked their latest published chapter complete.
  for (let chapter = 0; chapter < caelChapters.length - 1; chapter++) {
    const oldSave = structuredClone(next);
    oldSave.stories.cael = {
      ...oldSave.stories.cael!,
      chapter,
      complete: true,
    };
    assert.equal(
      advanceNarrative(oldSave, "cael", false)?.stories.cael?.chapter,
      chapter + 1,
    );
  }
  assert.deepEqual(
    publishedStories.map((story) => story.id),
    ["cael"],
  );
  assert.ok(
    caelChapters[0].paragraphs.some((paragraph) =>
      paragraph.startsWith("Cael breathed into his palm."),
    ),
  );
  assert.match(
    caelChapters[0].paragraphs[0],
    /^The setting sun dazzled Cael's eyes/,
  );
  assert.deepEqual(caelChapters[0].paragraphs.slice(-3), [
    "His decision was made. The sweat on his skin had dried. At that moment, he remembered his mother's words.",
    "'Never regret your decisions, Cael.'",
    '"For now, I will rest."',
  ]);
});

test("story API persists small account-specific progress and leaves legacy demos disabled", async () => {
  const db = await createDatabase(undefined, "memory://");
  const request = (path: string, token?: string, payload?: unknown) =>
    handleGuildApi(
      new NextRequest(`http://localhost/api/${path}`, {
        method: payload ? "POST" : "GET",
        headers: {
          ...(token ? { cookie: `${sessionCookie}=${token}` } : {}),
          ...(payload
            ? { "content-type": "application/json", origin: "http://localhost" }
            : {}),
        },
        ...(payload ? { body: JSON.stringify(payload) } : {}),
      }),
      path.split("/"),
      db,
    );
  try {
    assert.equal((await request("stories")).status, 401);
    const a = await authenticate(db, "register", {
      username: "story_reader_a",
      password: "password123",
    });
    const b = await authenticate(db, "register", {
      username: "story_reader_b",
      password: "password123",
    });
    const summary = await (await request("guild/summary", a.token)).json();
    const before = await (await request("stories", a.token)).json();
    assert.deepEqual(Object.keys(before.data), ["stories"]);
    assert.deepEqual(before.data.stories, {});
    const response = await request("stories/progress", a.token, {
      revision: summary.revision,
      command: ["playStory", "cael"],
    });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.ok(result.ok);
    assert.ok(result.changed.includes("stories"));
    assert.ok(!result.changed.includes("requests"));
    const after = await (await request("stories", a.token)).json();
    assert.equal(after.data.stories.cael.chapter, 0);
    assert.ok(JSON.stringify(after).length < 1000);
    assert.ok(!JSON.stringify(after).includes("The setting sun"));
    assert.deepEqual(
      (await (await request("stories", b.token)).json()).data.stories,
      {},
    );
    const [guild] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE owner_id=$1",
      [a.account.id],
    );
    const loaded = await getGuildSave(db, guild.id);
    assert.equal(loaded.state.stories.cael?.chapter, 0);
    assert.equal(loaded.state.day, summary.data.day);
    let latest = result;
    for (let chapter = 1; chapter < caelChapters.length; chapter++) {
      const nextResponse = await request("stories/progress", a.token, {
        revision: latest.revision,
        command: ["nextStory", "cael"],
      });
      assert.equal(nextResponse.status, 200);
      latest = await nextResponse.json();
      const reloaded = await getGuildSave(db, guild.id);
      assert.equal(reloaded.state.stories.cael?.chapter, chapter);
      assert.equal(
        reloaded.state.stories.cael?.complete,
        chapter === caelChapters.length - 1,
      );
      assert.equal(reloaded.state.day, summary.data.day);
    }
    assert.deepEqual(
      (await (await request("stories", b.token)).json()).data.stories,
      {},
    );
    for (const command of [
      ["playStory", "cael"],
      ["nextStory", "cael"],
      ["playStory", "main"],
    ]) {
      assert.equal(
        (
          await request("stories/progress", a.token, {
            revision: latest.revision,
            command,
          })
        ).status,
        422,
      );
    }
    assert.equal(
      (
        await request("stories/progress", a.token, {
          revision: latest.revision,
          command: ["playStory", "unknown"],
        })
      ).status,
      400,
    );
    // Reading remains available after gameplay ends.
    await db.query("UPDATE guilds SET government_phase=$2 WHERE owner_id=$1", [
      b.account.id,
      "closed",
    ]);
    const closed = await request("stories/progress", b.token, {
      revision: 0,
      command: ["playStory", "cael"],
    });
    assert.equal(closed.status, 200);
  } finally {
    await db.close();
  }
});
