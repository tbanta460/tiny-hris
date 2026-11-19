import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/server/db";
import {
  createGuildStart,
  createGuildPrototype,
} from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { flattenGuild, inflateGuild } from "../src/server/guild/relational";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";

test("relational codecs preserve foundation and story saves without a document column", () => {
  for (const original of [createGuildStart(), createGuildPrototype()]) {
    const state = normalizeWorld(original, 42);
    const restored = inflateGuild(flattenGuild(state));
    assert.deepEqual(
      JSON.parse(JSON.stringify(normalizeWorld(restored, 42))),
      JSON.parse(JSON.stringify(state)),
    );
  }
});

test("fresh database has only guild/account tables and relational saves persist", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const original = await createGuildSave(db, "test-guild");
    const updated = await updateGuildSave(db, "test-guild", 0, ["nextDay"]);
    assert.ok(updated?.ok);
    assert.equal(
      (await getGuildSave(db, "test-guild")).state.day,
      original.state.day + 1,
    );
    const [count] = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM guild_members",
    );
    assert.equal(count.count, 6);
    const tables = await db.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname=$1",
      ["public"],
    );
    assert.ok(
      !tables.some((row) =>
        ["GuildSaves", "Players", "AttendanceRecords"].includes(row.tablename),
      ),
    );
    const [foreignKeys] = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM pg_constraint WHERE contype='f'",
    );
    assert.ok(foreignKeys.count > 25);
  } finally {
    await db.close();
  }
});
