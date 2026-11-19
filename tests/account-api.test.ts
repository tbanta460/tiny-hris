import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { createDatabase } from "../src/server/db";
import { handleGuildApi } from "../src/server/api";
import {
  authenticate,
  findAccount,
  verifyPassword,
  hashToken,
  sessionCookie,
} from "../src/server/auth";
import { createGuildSave, getGuildSave } from "../src/server/guild/save";
import { guildResource } from "../src/server/guild/resources";
import {
  persistGuildRows,
  loadGuildRows,
  inflateGuild,
} from "../src/server/guild/relational";

test("username auth, isolated feature APIs, scoped mutations, stale revisions and logout", async () => {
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
    assert.equal((await request("guild/summary")).status, 401);
    const a = await authenticate(db, "register", {
      username: "player_a",
      password: "password123",
    });
    const b = await authenticate(db, "register", {
      username: "player_b",
      password: "password123",
    });
    assert.equal(a.account.role, "player");
    await assert.rejects(
      authenticate(db, "login", {
        username: "player_a",
        password: "wrongpass",
      }),
      { status: 401 },
    );
    await assert.rejects(
      authenticate(db, "register", {
        username: "PLAYER_A",
        password: "password123",
      }),
      { status: 409 },
    );
    const [stored] = await db.query<{ password_hash: string }>(
      "SELECT password_hash FROM accounts WHERE id=$1",
      [a.account.id],
    );
    assert.notEqual(stored.password_hash, "password123");
    assert.ok(await verifyPassword("password123", stored.password_hash));
    const forwarded = await handleGuildApi(
      new NextRequest("http://localhost:3104/api/auth/login", {
        method: "POST",
        headers: {
          host: "127.0.0.1:3104",
          origin: "http://127.0.0.1:3104",
          "content-type": "application/json",
        },
        body: JSON.stringify({ username: "player_a", password: "password123" }),
      }),
      ["auth", "login"],
      db,
    );
    assert.equal(forwarded.status, 200);
    const rejected = await handleGuildApi(
      new NextRequest("http://localhost/api/auth/login", {
        method: "POST",
        headers: {
          host: "localhost",
          origin: "https://other.example",
          "content-type": "application/json",
        },
        body: JSON.stringify({ username: "player_a", password: "password123" }),
      }),
      ["auth", "login"],
      db,
    );
    assert.equal(rejected.status, 403);
    const summary = await (await request("guild/summary", a.token)).json();
    assert.ok(!("members" in summary.data));
    assert.ok(!("requests" in summary.data));
    assert.equal(summary.counts.members, 6);
    const list = await (await request("members", a.token)).json();
    assert.equal(list.data.members.length, 6);
    assert.deepEqual(Object.keys(list.data), ["members"]);
    const member = await (await request("members/elara", a.token)).json();
    assert.equal(member.data.members.length, 1);
    assert.equal(member.data.members[0].id, "elara");
    const action = await request("guild/day", a.token, {
      revision: summary.revision,
      command: ["nextDay"],
    });
    assert.equal(action.status, 200);
    const changed = await action.json();
    assert.ok(!("state" in changed));
    assert.ok(!("data" in changed));
    assert.ok(JSON.stringify(changed).length < 1500);
    assert.equal(
      (
        await request("guild/day", a.token, {
          revision: 0,
          command: ["nextDay"],
        })
      ).status,
      409,
    );
    assert.equal(
      (await (await request("guild/summary", b.token)).json()).data.day,
      1,
    );
    assert.equal(
      (
        await request("admin/commands", a.token, {
          revision: 1,
          command: ["adminForestFire", "mistwood", "high"],
        })
      ).status,
      422,
    );
    assert.equal(
      (
        await request("members/elara/rest", a.token, {
          revision: 1,
          command: ["rest", "rowan"],
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await request("guild/day", undefined, {
          revision: 0,
          command: ["nextDay"],
        })
      ).status,
      401,
    );
    const logout = await request("auth/logout", a.token, {});
    assert.equal(logout.status, 200);
    assert.equal(await findAccount(db, a.token), undefined);
    const logged = await request("auth/login", undefined, {
      username: "player_a",
      password: "password123",
    });
    assert.equal(logged.status, 200);
    assert.match(logged.headers.get("set-cookie") ?? "", /HttpOnly/i);
  } finally {
    await db.close();
  }
});

test("legacy browser save is claimed once by its owner without resetting progress", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const token = randomBytes(32).toString("hex");
    await createGuildSave(db, hashToken(token));
    await db.query(
      "UPDATE guilds SET day=9,gold=1234,revision=7 WHERE legacy_token_hash=$1",
      [hashToken(token)],
    );
    const a = await authenticate(
      db,
      "register",
      { username: "claim_owner", password: "password123" },
      token,
    );
    const b = await authenticate(
      db,
      "register",
      { username: "claim_other", password: "password123" },
      token,
    );
    const rows = await db.query<{
      owner_id: string;
      day: number;
      gold: number;
      revision: number;
    }>("SELECT owner_id,day,gold,revision FROM guilds");
    assert.equal(rows.find((row) => row.owner_id === a.account.id)!.day, 9);
    assert.equal(
      rows.find((row) => row.owner_id === a.account.id)!.revision,
      7,
    );
    assert.equal(rows.find((row) => row.owner_id === b.account.id)!.day, 1);
  } finally {
    await db.close();
  }
});

test("reports are SQL-paginated, foreign keys isolate members, and RLS denies browser roles", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "paging");
    const [guild] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE legacy_token_hash=$1",
      ["paging"],
    );
    const state = (await getGuildSave(db, "paging")).state;
    state.reports = Array.from({ length: 63 }, (_, index) => ({
      id: `page-${index}`,
      day: 1,
      title: `Report ${index}`,
      body: "Testing",
      type: "guild" as const,
      unread: true,
    }));
    await db.transaction(async (sql) =>
      persistGuildRows(
        sql,
        guild.id,
        state,
        await loadGuildRows(sql, guild.id),
      ),
    );
    const first = await guildResource(
      db,
      guild.id,
      "reports",
      new URLSearchParams(),
    );
    const last = await guildResource(
      db,
      guild.id,
      "reports",
      new URLSearchParams("page=3"),
    );
    assert.equal(first.data.reports!.length, 25);
    assert.equal(last.data.reports!.length, 13);
    assert.equal(last.hasMore, false);
    assert.equal(first.total, 63);
    const before = await loadGuildRows(db, guild.id);
    const next = inflateGuild(before);
    next.reports.unshift({
      id: "new-first",
      day: 2,
      title: "new",
      body: "new",
      type: "guild",
      unread: true,
    });
    await db.transaction((sql) =>
      persistGuildRows(sql, guild.id, next, before),
    );
    const [original] = await db.query<{ ordinal: number }>(
      "SELECT ordinal FROM guild_reports WHERE guild_id=$1 AND id=$2",
      [guild.id, "page-0"],
    );
    assert.equal(original.ordinal, 0);
    await db.query("CREATE ROLE public_test");
    await db.query("GRANT USAGE ON SCHEMA public TO public_test");
    await db.query(
      "GRANT SELECT ON ALL TABLES IN SCHEMA public TO public_test",
    );
    await db.query("SET ROLE public_test");
    assert.deepEqual(await db.query("SELECT * FROM guilds"), []);
    assert.deepEqual(await db.query("SELECT * FROM accounts"), []);
    await db.query("RESET ROLE");
    const unprotected = await db.query(
      "SELECT tablename FROM pg_tables WHERE schemaname=$1 AND NOT rowsecurity",
      ["public"],
    );
    assert.deepEqual(unprotected, []);
  } finally {
    await db.close();
  }
});
