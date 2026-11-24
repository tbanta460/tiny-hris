import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { guildRules } from "../src/server/guild/rules";
import {
  assignmentBenefits,
  assignmentFatigue,
  assignmentTrust,
  balanceOpenRequest,
} from "../src/Data/questBalance";
import {
  refreshTierRequests,
  boardTierTemplates,
} from "../src/Data/boardTiers";
import { isLocalRequest } from "../src/Data/localRequests";
import { canDeploy } from "../src/Data/guildPrototype";
import { missionTiming } from "../src/Data/missionTiming";
import { monsterById } from "../src/Data/monsters";
import { veteran, gear } from "./fixtures/endgame";
import type { GuildNotice } from "../src/Types/guild";
function player() {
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
  return {
    get: () => state,
    rules,
    day: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, 7), notice: state.notice };
      return state;
    },
  };
}

test("board tiers unlock by certification and use consistent species tiers, free party size and actual travel", () => {
  const seed = normalizeWorld(createGuildStart(7), 7);
  assert.equal(
    refreshTierRequests(seed).filter((r) => r.boardTemplateId).length,
    0,
  );
  seed.members[0].rank = 5;
  const requests = refreshTierRequests(seed).filter((r) => r.boardTemplateId);
  assert.equal(requests.length, 4);
  for (const [i, r] of requests.entries()) {
    assert.equal(r.rank, ["II", "III", "IV", "V"][i]);
    assert.equal(r.partySize, 1);
    assert.equal(monsterById(r.encounter!.monsterId)!.tier, i + 2);
    assert.ok(r.suggestedTeamSize! >= 2);
    assert.ok(r.reward > 0);
    const timing = missionTiming([seed.members[0]], r, seed.equipment, "safe");
    assert.equal(timing.durationDays, [1, 3, 5, 6][i]);
  }
  assert.deepEqual(refreshTierRequests({ ...seed, requests }), requests);
  const completed = requests.map((r) => ({
    ...r,
    status: "completed" as const,
  }));
  assert.equal(refreshTierRequests({ ...seed, requests: completed }).length, 4);
  assert.equal(boardTierTemplates.length, 4);
});

test("higher work prices cover suggested member-days, preparation and a treatment reserve; routine XP remains smaller", () => {
  const p = player(),
    state = p.get();
  state.members[0].rank = 5;
  const requests = refreshTierRequests(state).filter((r) => r.boardTemplateId);
  const local = state.requests.find(isLocalRequest)!;
  let lastReward = 0,
    lastFatigue = assignmentFatigue(local);
  for (const r of requests) {
    const timing = missionTiming([], r),
      upkeep = r.suggestedTeamSize! * timing.durationDays * 18;
    const guildIncome = r.reward - Math.floor(r.reward * 0.3);
    assert.ok(guildIncome - r.cost - upkeep > 0);
    assert.ok(r.reward > lastReward);
    lastReward = r.reward;
    assert.ok(
      assignmentBenefits(r).guildXp > assignmentBenefits(local).guildXp,
    );
    assert.ok(
      assignmentBenefits(r).levelXp > assignmentBenefits(local).levelXp,
    );
    assert.ok(assignmentFatigue(r) >= lastFatigue);
    lastFatigue = assignmentFatigue(r);
    assert.deepEqual(balanceOpenRequest(r), r);
  }
  const accepted = { ...requests[0], status: "active" as const };
  assert.deepEqual(balanceOpenRequest(accepted), accepted);
});

test("three rotating local workers sustain six members over thirty days without requiring every member to work", () => {
  const p = player(),
    opening = p.get().gold;
  let peakFatigue = 0;
  for (let day = 0; day < 30; day++) {
    const available = p
      .get()
      .members.filter(canDeploy)
      .sort((a, b) => a.fatigue - b.fatigue)
      .slice(0, 3);
    assert.equal(available.length, 3);
    const jobs = p
      .get()
      .requests.filter((r) => isLocalRequest(r) && r.status === "open")
      .slice(0, 3);
    for (let i = 0; i < 3; i++)
      assert.equal(p.rules.dispatch(jobs[i].id, [available[i].id]), true);
    const beforeTrust = p.get().publicTrust;
    const after = p.day();
    assert.ok(after.publicTrust - beforeTrust <= 1);
    peakFatigue = Math.max(peakFatigue, ...after.members.map((m) => m.fatigue));
    assert.ok(after.members.every((m) => m.status !== "dead" && !m.injury));
  }
  assert.ok(p.get().gold > opening);
  assert.ok(peakFatigue <= 24);
  assert.equal(p.get().eventSystem!.guildXp, 30 * 3 * 2);
  assert.ok(p.get().members.every((m) => m.level <= 3));
  assert.equal(p.get().government!.phase, "normal");
});

test("exhaustion blocks departures and rest restores availability; only repeated senior chores lower trust and event work is exempt", () => {
  const p = player(),
    member = p.get().members[0],
    request = p.get().requests.find(isLocalRequest)!;
  member.fatigue = 81;
  assert.equal(canDeploy(member), false);
  assert.equal(p.rules.dispatch(request.id, [member.id]), false);
  p.rules.rest(member.id);
  p.day();
  assert.equal(
    canDeploy(p.get().members.find((m) => m.id === member.id)!),
    true,
  );
  const senior = { ...member, rank: 4 };
  assert.equal(assignmentTrust(senior, request, true), 1);
  assert.equal(
    assignmentTrust({ ...senior, underRankAssignments: 2 }, request, true),
    -2,
  );
  assert.equal(
    assignmentTrust(
      senior,
      {
        ...request,
        eventAction: "hunt",
        eventId: "test",
        eventPriority: "low",
      },
      true,
    ),
    1,
  );
  assert.equal(assignmentFatigue(request), 12);
});

test("balanced quest rewards never alter the existing Dragon matchup or permit a solo victory", () => {
  const state = player().get();
  state.members = [
    veteran("Archer", "a"),
    veteran("Archer", "b"),
    veteran("Archer", "c"),
    veteran("Priest", "p"),
  ];
  state.members[0].rank = 5;
  const dragon = refreshTierRequests(state).find(
    (r) => r.boardTemplateId === "ember-dragon",
  )!;
  assert.equal(
    missionTiming(state.members, dragon, gear(state.members), "determined", {
      tactics: "offensive",
    }).assessment.likelySuccess,
    true,
  );
  assert.equal(
    missionTiming(
      [state.members[0]],
      dragon,
      gear(state.members),
      "determined",
      { tactics: "offensive" },
    ).assessment.likelySuccess,
    false,
  );
});
