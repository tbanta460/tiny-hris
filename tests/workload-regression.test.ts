import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { guildRules } from "../src/server/guild/rules";
import { isLocalRequest } from "../src/Data/localRequests";
import { enterDungeon, advanceDungeonDay } from "../src/server/guild/dungeon";
import { dungeonEncounterCoins } from "../src/Data/dungeon";
import { veteran, gear } from "./fixtures/endgame";
import type { GuildNotice } from "../src/Types/guild";

test("small errands have a daily trust cap and cannot hide critical regional needs", () => {
  for (const crisis of [false, true]) {
    let state = {
      ...normalizeWorld(createGuildStart(7), 7),
      notice: null as GuildNotice | null,
    };
    state.eventSystem!.schedulingEnabled = false;
    const rules = guildRules(
      () => state,
      (patch) => {
        state = { ...state, ...patch };
      },
    );
    const before = state.publicTrust;
    if (crisis)
      for (const supply of Object.values(state.eventSystem!.supplies)) {
        supply.foodScore = 0;
        supply.stock = 0;
      }
    const jobs = state.requests.filter(isLocalRequest),
      members = state.members;
    for (let i = 0; i < 5; i++)
      assert.equal(rules.dispatch(jobs[i].id, [members[i].id]), true);
    rules.nextDay();
    assert.ok(state.publicTrust - before <= (crisis ? 0 : 1));
  }
});

test("new dungeon budgets include travel while pre-update runs retain their old coins and fatigue", () => {
  for (const legacy of [false, true]) {
    const state = normalizeWorld(createGuildStart(7), 7);
    state.gold = 10000;
    state.members = [
      veteran("Archer", "a"),
      veteran("Mage", "m"),
      veteran("Priest", "p"),
    ];
    state.equipment = gear(state.members);
    assert.equal(
      enterDungeon(
        state,
        1,
        state.members.map((m) => m.id),
        "balanced",
      ),
      null,
    );
    if (legacy) delete state.dungeon!.runs[0].balanceVersion;
    let next = state;
    while (next.dungeon!.runs[0].phase !== "completed") {
      const day = next.day + 1;
      next = { ...advanceDungeonDay(next, day), day };
    }
    const run = next.dungeon!.runs[0];
    assert.equal(run.outcome, "cleared");
    assert.equal(
      run.coins,
      legacy
        ? 77
        : dungeonEncounterCoins(1, false) + dungeonEncounterCoins(1, true),
    );
    assert.equal(next.members[0].fatigue, legacy ? 12 : 28);
  }
  for (let floor = 1; floor <= 10; floor++) {
    const coins =
      dungeonEncounterCoins(floor, false) + dungeonEncounterCoins(floor, true);
    const team = Math.min(4, 1 + Math.ceil(floor / 3));
    assert.ok(coins * 0.7 - team * 6 * 18 - (20 + floor * 8) > 0);
  }
});
