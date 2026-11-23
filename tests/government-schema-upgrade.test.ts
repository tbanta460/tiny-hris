import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";

test("migration11 reopens a real schema10 database without changing accepted work, funds, members or property", async () => {
  const directory = await mkdtemp(
    path.join(tmpdir(), "guild-government-upgrade-"),
  );
  const location = path.join(directory, "postgres");
  try {
    const first = await createDatabase(undefined, location);
    const initial = await createGuildSave(first, "government-upgrade");
    const sent = await updateGuildSave(first, "government-upgrade", 0, [
      "dispatch",
      "local-herbs-1",
      [initial.state.members[0].id],
    ]);
    assert.ok(sent?.ok);
    const [{ id }] = await first.query<{ id: string }>(
      "SELECT id FROM guilds WHERE legacy_token_hash='government-upgrade'",
    );
    const snapshot = async (db: typeof first) => ({
      guild: await db.query(
        'SELECT id,day,gold,revision,"publicTrust",defined_paths FROM guilds ORDER BY id',
      ),
      members: await db.query(
        "SELECT to_jsonb(t) AS row FROM guild_members t ORDER BY guild_id,id",
      ),
      equipment: await db.query(
        "SELECT to_jsonb(t) AS row FROM guild_equipment t ORDER BY guild_id,id",
      ),
      expeditions: await db.query(
        "SELECT to_jsonb(t) AS row FROM guild_expeditions t ORDER BY guild_id,id",
      ),
    });
    const governmentPaths = [
      "government.phase",
      "government.criticalDays",
      "government.lastDay",
      "government.warningDay",
      "government.takeoverDay",
      "government.closedDay",
    ];
    await first.query(
      "UPDATE guilds SET defined_paths=ARRAY(SELECT unnest(defined_paths) EXCEPT SELECT unnest($1::text[]))",
      [governmentPaths],
    );
    await first.query(
      'UPDATE guild_requests SET defined_paths=ARRAY(SELECT unnest(defined_paths) EXCEPT SELECT unnest($1::text[])),"guildXpReward"=20',
      [["balanceVersion", "boardTemplateId", "suggestedTeamSize"]],
    );
    const dropped: [string, string][] = [
      ...["balanceVersion", "boardTemplateId", "suggestedTeamSize"].map(
        (column) => ["guild_requests", column] as [string, string],
      ),
      ["guild_regions", "distressPressure"],
      ["guild_dungeon_runs", "balanceVersion"],
      ...governmentPaths.map(
        (key) => ["guilds", key.replaceAll(".", "_")] as [string, string],
      ),
    ];
    for (const [table, column] of dropped)
      await first.query(`ALTER TABLE ${table} DROP COLUMN "${column}"`);
    await first.query('DELETE FROM "SchemaMigrations" WHERE version=11');
    const before = await snapshot(first);
    const accepted = (
      await first.query<{ reward: number; duration: number; status: string }>(
        "SELECT reward,duration,status FROM guild_requests WHERE guild_id=$1 AND id=$2",
        [id, "local-herbs-1"],
      )
    )[0];
    await first.close();
    const second = await createDatabase(undefined, location);
    try {
      assert.deepEqual(await snapshot(second), before);
      assert.deepEqual(
        (
          await second.query(
            "SELECT reward,duration,status FROM guild_requests WHERE guild_id=$1 AND id=$2",
            [id, "local-herbs-1"],
          )
        )[0],
        accepted,
      );
      const restored = await getGuildSave(second, "government-upgrade");
      assert.equal(
        restored.state.requests.find((r) => r.id === "local-herbs-1")!
          .balanceVersion,
        undefined,
      );
      assert.ok(
        restored.state.requests
          .filter((r) => r.status === "open")
          .every((r) => r.balanceVersion === 1),
      );
      assert.equal(
        (
          await second.query<{ version: number }>(
            'SELECT max(version)::int AS version FROM "SchemaMigrations"',
          )
        )[0].version,
        11,
      );
      const next = await updateGuildSave(
        second,
        "government-upgrade",
        restored.revision,
        ["nextDay"],
      );
      assert.ok(next?.ok);
      assert.equal(next.state.expeditions[0].status, "completed");
    } finally {
      await second.close();
    }
  } finally {
    assert.equal(path.dirname(directory), tmpdir());
    assert.ok(path.basename(directory).startsWith("guild-government-upgrade-"));
    await rm(directory, { recursive: true, force: true });
  }
});
