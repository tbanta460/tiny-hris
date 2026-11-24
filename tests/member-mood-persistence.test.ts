import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { tmpdir } from "node:os";
import { mkdtemp, rm } from "node:fs/promises";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { guildResource } from "../src/server/guild/resources";

test("migration12 adds only nullable repetition columns and preserves existing progress", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "guild-mood-upgrade-"));
  const location = path.join(directory, "postgres");
  let db = await createDatabase(undefined, location);
  try {
    const save = await createGuildSave(db, "mood-upgrade");
    const memberId = save.state.members[0].id;
    await db.query(
      "UPDATE guild_members SET rank=3,mood=80,trust=80 WHERE id=$1",
      [memberId],
    );
    const snapshot = async () => {
      const tables = [
        "guilds",
        "guild_members",
        "guild_candidate_profiles",
        "guild_equipment",
        "guild_requests",
        "guild_expeditions",
        "guild_regions",
      ];
      return Promise.all(
        tables.map((table) =>
          db.query(
            `SELECT to_jsonb(t) - 'underRankAssignments' AS row FROM ${table} t ORDER BY to_jsonb(t)::text`,
          ),
        ),
      );
    };
    for (const table of ["guild_members", "guild_candidate_profiles"])
      await db.query(`ALTER TABLE ${table} DROP COLUMN "underRankAssignments"`);
    await db.query('DELETE FROM "SchemaMigrations" WHERE version=12');
    const before = await snapshot();
    await db.close();
    db = await createDatabase(undefined, location);
    assert.deepEqual(await snapshot(), before);
    let current = await getGuildSave(db, "mood-upgrade");
    assert.equal(current.state.members[0].underRankAssignments, undefined);
    for (let n = 0; n < 3; n++) {
      const request = current.state.requests.find(
        (r) => r.status === "open" && r.id.startsWith("local-herbs-"),
      )!;
      const sent = await updateGuildSave(db, "mood-upgrade", current.revision, [
        "dispatch",
        request.id,
        [memberId],
      ]);
      assert.ok(sent?.ok);
      const returned = await updateGuildSave(
        db,
        "mood-upgrade",
        sent.revision,
        ["nextDay"],
      );
      assert.ok(returned?.ok);
      current = await getGuildSave(db, "mood-upgrade");
      const member = current.state.members.find((m) => m.id === memberId)!;
      assert.equal(member.underRankAssignments, n + 1);
      assert.equal(member.mood, 80);
      assert.equal(member.trust, [81, 82, 80][n]);
    }
    await db.close();
    db = await createDatabase(undefined, location);
    const restored = await getGuildSave(db, "mood-upgrade");
    const member = restored.state.members.find((m) => m.id === memberId)!;
    assert.equal(member.underRankAssignments, 3);
    const [{ id }] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE legacy_token_hash='mood-upgrade'",
    );
    const response = await guildResource(
      db,
      id,
      "members",
      new URLSearchParams({ memberId }),
    );
    assert.equal(response.data.members?.[0].underRankAssignments, 3);
    assert.equal(
      restored.state.members.find((m) => m.id === memberId)!.mood,
      80,
    );
  } finally {
    await db.close();
    assert.equal(path.dirname(directory), tmpdir());
    assert.ok(path.basename(directory).startsWith("guild-mood-upgrade-"));
    await rm(directory, { recursive: true, force: true });
  }
});
