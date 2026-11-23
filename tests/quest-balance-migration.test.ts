import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { migrateQuestBalance } from "../src/server/db/questBalanceUpgrade";
import { guildResource } from "../src/server/guild/resources";
import { createGuildStart } from "../src/server/guild/seed";
import { handleGuildApi } from "../src/server/api";
import { NextRequest } from "next/server";
import { commandEndpoint } from "../src/Types/apiRoutes";
import type { GuildCommand } from "../src/server/guild/commands";

test("balance migration preserves accepted missions and all non-board progression, quotes open jobs, and is repeatable", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const seed = createGuildStart(7);
    seed.members[0].rank = 5;
    const initial = await createGuildSave(db, "balance-upgrade", seed);
    const sent = await updateGuildSave(db, "balance-upgrade", 0, [
      "dispatch",
      "local-herbs-1",
      [initial.state.members[0].id],
    ]);
    assert.ok(sent?.ok);
    const before = await getGuildSave(db, "balance-upgrade");
    await db.transaction(migrateQuestBalance);
    const after = await getGuildSave(db, "balance-upgrade");
    const { requests: _before, ...oldProgress } = before.state,
      { requests: _after, ...newProgress } = after.state;
    assert.deepEqual(newProgress, oldProgress);
    assert.equal(after.revision, before.revision);
    assert.deepEqual(
      after.state.requests.find((r) => r.id === "local-herbs-1"),
      before.state.requests.find((r) => r.id === "local-herbs-1"),
    );
    assert.ok(
      after.state.requests
        .filter((r) => r.status === "open")
        .every((r) => r.balanceVersion === 1),
    );
    await db.transaction(migrateQuestBalance);
    assert.deepEqual(await getGuildSave(db, "balance-upgrade"), after);
    const [{ id }] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE legacy_token_hash='balance-upgrade'",
    );
    const rank = await guildResource(
      db,
      id,
      "requests",
      new URLSearchParams({ status: "open", rank: "V" }),
    );
    assert.ok(rank.data.requests!.length > 0);
    assert.ok(rank.data.requests!.every((r) => r.rank === "V"));
    assert.equal(rank.statusCounts!.open, rank.data.requests!.length);
  } finally {
    await db.close();
  }
});

test("government admin API requires an admin account and day-preview suspends costs only after takeover", async () => {
  const db = await createDatabase(undefined, "memory://");
  const originalDebug = process.env.GUILD_DEBUG_ADMIN;
  process.env.GUILD_DEBUG_ADMIN = "true";
  try {
    const register = await handleGuildApi(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: "government_api",
          password: "test-password123",
        }),
      }),
      ["auth", "register"],
      db,
    );
    assert.equal(register.status, 201);
    const cookie = register.headers.get("set-cookie")!.split(";")[0];
    let revision = 0;
    const command = async (value: GuildCommand) => {
      const route = commandEndpoint(value);
      return handleGuildApi(
        new NextRequest("http://localhost/api/" + route, {
          method: "POST",
          headers: { cookie, "content-type": "application/json" },
          body: JSON.stringify({ revision, command: value }),
        }),
        route.split("/"),
        db,
      );
    };
    assert.equal(
      (await command(["adminGovernmentScenario", "collapse"])).status,
      422,
    );
    await db.query(
      "UPDATE accounts SET role='admin' WHERE username='government_api'",
    );
    for (const value of [
      ["adminSetSchedule", false],
      ["adminGovernmentScenario", "collapse"],
      ["nextDay"],
      ["nextDay"],
      ["nextDay"],
    ] as GuildCommand[]) {
      const response = await command(value);
      assert.equal(
        response.status,
        200,
        JSON.stringify(await response.clone().json()),
      );
      revision = (await response.json()).revision;
    }
    const preview = await handleGuildApi(
      new NextRequest("http://localhost/api/guild/day-preview", {
        headers: { cookie },
      }),
      ["guild", "day-preview"],
      db,
    );
    assert.equal(preview.status, 200);
    const data = await preview.json();
    assert.equal(data.upkeep, 0);
    assert.deepEqual(data.due, []);
    const locked = await command(["purchaseStock", "sword", 1]);
    assert.equal(locked.status, 422);
    const summary = await handleGuildApi(
      new NextRequest("http://localhost/api/guild/summary", {
        headers: { cookie },
      }),
      ["guild", "summary"],
      db,
    );
    assert.equal((await summary.json()).data.government.phase, "takeover");
  } finally {
    if (originalDebug === undefined) delete process.env.GUILD_DEBUG_ADMIN;
    else process.env.GUILD_DEBUG_ADMIN = originalDebug;
    await db.close();
  }
});
