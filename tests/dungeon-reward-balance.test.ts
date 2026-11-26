import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { enterDungeon, advanceDungeonDay } from "../src/server/guild/dungeon";
import {
  dungeonDailyXp,
  dungeonXpMultiplier,
  dungeonLootChance,
  dungeonLootAttempts,
  recommendDungeonTeam,
} from "../src/Data/dungeon";
import { assignmentBenefits } from "../src/Data/questBalance";
import { isLocalRequest } from "../src/Data/localRequests";
import { guildNameForDisplay } from "../src/Data/branding";
import { veteran, gear } from "./fixtures/endgame";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { guildResource } from "../src/server/guild/resources";
import type { GuildState } from "../src/Types/guild";

function finish(state: GuildState) {
  for (let i = 0; i < 40 && state.dungeon!.runs[0].phase !== "completed"; i++) {
    const day = state.day + 1;
    state = { ...advanceDungeonDay(state, day), day };
  }
  assert.equal(state.dungeon!.runs[0].phase, "completed");
  return state;
}

test("floor-one training competes with local work after travel without changing loot tradeoffs", () => {
  const state = normalizeWorld(createGuildStart(7), 7);
  state.eventSystem!.schedulingEnabled = false;
  const team = recommendDungeonTeam(
    state.members,
    state.equipment,
    1,
    "balanced",
    { tactics: "balanced" },
    { goal: "training", days: 5 },
  );
  assert.ok(team.length > 0);
  const initialGuildXp = state.eventSystem!.guildXp;
  assert.equal(
    enterDungeon(
      state,
      1,
      team,
      "balanced",
      { tactics: "balanced" },
      { goal: "training", days: 5 },
    ),
    null,
  );
  const completed = finish(state);
  const run = completed.dungeon!.runs[0];
  assert.equal(run.balanceVersion, 3);
  assert.equal(run.explorationDays, 5);
  assert.equal(run.settledDay! - run.departedDay, 9);
  assert.equal(run.pendingLevelXp, 105);
  assert.equal(completed.eventSystem!.guildXp, initialGuildXp);
  for (const member of completed.members.filter((m) => team.includes(m.id))) {
    assert.equal(member.level, 2);
    assert.equal(member.levelXp, 5);
  }
  const localXp = assignmentBenefits(
    state.requests.find(isLocalRequest)!,
  ).levelXp;
  assert.ok(run.pendingLevelXp! / 9 > localXp);
  assert.equal(dungeonLootChance("training"), 0.3);
  assert.equal(dungeonLootAttempts("training"), 1);
  assert.equal(dungeonLootChance("loot"), 0.75);
  assert.equal(dungeonLootAttempts("loot"), 2);
  assert.equal(dungeonDailyXp(1), 14);
  assert.equal(dungeonDailyXp(10), 32);
  assert.equal(dungeonXpMultiplier("training"), 1.5);
});

test("version-two runs keep their old pending and future rewards while new runs use the new curve", () => {
  const original = normalizeWorld(createGuildStart(7), 7);
  original.members = [veteran("Archer"), veteran("Priest")].map((m) => ({
    ...m,
    level: 10,
    levelXp: 0,
  }));
  original.equipment = gear(original.members);
  original.eventSystem!.schedulingEnabled = false;
  const ids = original.members.map((m) => m.id);
  assert.equal(
    enterDungeon(original, 1, ids, "balanced", undefined, {
      goal: "training",
      days: 5,
    }),
    null,
  );
  const legacy = structuredClone(original);
  legacy.dungeon!.runs[0].balanceVersion = 2;
  const first = legacy.dungeon!.runs[0].nextActionDay;
  const partial = { ...advanceDungeonDay(legacy, first), day: first };
  assert.equal(partial.dungeon!.runs[0].pendingLevelXp, 3);
  const completed = finish(partial);
  assert.equal(completed.dungeon!.runs[0].pendingLevelXp, 15);
  assert.equal(completed.members[0].levelXp, 15);
  const fresh = finish(original);
  assert.equal(fresh.dungeon!.runs[0].pendingLevelXp, 105);
  assert.equal(fresh.members[0].levelXp, 105);
});

test("default branding updates on summary and command reads while custom guild names and progress survive", async () => {
  assert.equal(guildNameForDisplay("Silverbranch"), "Guild Manager");
  assert.equal(guildNameForDisplay("Dawnwatch"), "Dawnwatch");
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "brand-default");
    const [guild] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE legacy_token_hash=$1",
      ["brand-default"],
    );
    await db.query('UPDATE guilds SET "guildName"=$2 WHERE id=$1', [
      guild.id,
      "Silverbranch",
    ]);
    const summary = await guildResource(
      db,
      guild.id,
      "summary",
      new URLSearchParams(),
    );
    assert.equal(summary.data.guildName, "Guild Manager");
    const before = await getGuildSave(db, "brand-default");
    assert.equal(before.state.guildName, "Guild Manager");
    const rename = await updateGuildSave(db, "brand-default", 0, [
      "rename",
      "Dawnwatch",
    ]);
    assert.ok(rename?.ok);
    const after = await getGuildSave(db, "brand-default");
    assert.equal(after.state.guildName, "Dawnwatch");
    assert.equal(after.state.day, before.state.day);
    assert.deepEqual(after.state.members, before.state.members);
    assert.equal(after.state.gold, before.state.gold);
  } finally {
    await db.close();
  }
});
