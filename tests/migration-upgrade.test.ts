import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDatabase } from "../src/server/db";
import { migrateLegacyGuilds } from "../src/server/db/upgrade";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { seedFromString } from "../src/Data/monsterAttack";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";

test("legacy JSONB is converted losslessly and retired tables are removed transactionally", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const state = normalizeWorld(createGuildStart(), seedFromString("legacy"));
    state.day = 2;
    state.gold = 2732;
    await db.query(
      'CREATE TABLE "GuildSaves" ("tokenHash" TEXT PRIMARY KEY,state JSONB,revision INTEGER)',
    );
    await db.query('INSERT INTO "GuildSaves" VALUES($1,$2::jsonb,7)', [
      "legacy",
      JSON.stringify(state),
    ]);
    await db.query('CREATE TABLE "Players" (id INTEGER PRIMARY KEY)');
    await db.transaction(migrateLegacyGuilds);
    const restored = await getGuildSave(db, "legacy");
    assert.deepEqual(restored.state, state);
    assert.equal(restored.revision, 7);
    const tables = await db.query<{ name: string | null }>(
      "SELECT to_regclass($1)::text AS name",
      ['public."GuildSaves"'],
    );
    assert.equal(tables[0].name, null);
    assert.equal(
      (
        await db.query<{ name: string | null }>(
          "SELECT to_regclass($1)::text AS name",
          ['public."Players"'],
        )
      )[0].name,
      null,
    );
  } finally {
    await db.close();
  }
});

test("legacy HRIS with actual data and its dependencies is retained", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await db.query('CREATE TABLE "Players" (id INTEGER PRIMARY KEY)');
    await db.query('INSERT INTO "Players" VALUES(1)');
    await db.transaction(migrateLegacyGuilds);
    assert.equal(
      (
        await db.query<{ count: number }>(
          'SELECT count(*)::int AS count FROM "Players"',
        )
      )[0].count,
      1,
    );
  } finally {
    await db.close();
  }
});

test("relational progress survives close/reopen and migration versions stay stable", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "guild-relational-"));
  const location = path.join(directory, "postgres");
  try {
    const first = await createDatabase(undefined, location);
    await createGuildSave(first, "persistent");
    const changed = await updateGuildSave(first, "persistent", 0, ["nextDay"]);
    assert.ok(changed?.ok);
    await first.query(
      "UPDATE catalog_monsters SET hp=4200 WHERE id='ember-dragon'",
    );
    await first.query('DELETE FROM "SchemaMigrations" WHERE version=9');
    await first.close();
    const second = await createDatabase(undefined, location);
    try {
      assert.deepEqual(
        (await getGuildSave(second, "persistent")).state,
        changed.state,
      );
      assert.equal(
        (
          await second.query<{ hp: number }>(
            "SELECT hp FROM catalog_monsters WHERE id='ember-dragon'",
          )
        )[0].hp,
        1900,
      );
      assert.deepEqual(
        await second.query(
          'SELECT version FROM "SchemaMigrations" ORDER BY version',
        ),
        [
          { version: 4 },
          { version: 5 },
          { version: 6 },
          { version: 7 },
          { version: 8 },
          { version: 9 },
          { version: 10 },
          { version: 11 },
          { version: 12 },
          { version: 13 },
        ],
      );
    } finally {
      await second.close();
    }
  } finally {
    // Only this exact test-created temporary directory may be removed.
    assert.equal(path.dirname(directory), tmpdir());
    assert.ok(path.basename(directory).startsWith("guild-relational-"));
    await rm(directory, { recursive: true, force: true });
  }
});
