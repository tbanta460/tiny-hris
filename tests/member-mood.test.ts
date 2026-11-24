import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { guildRules } from "../src/server/guild/rules";
import { resolveMissionOutcome } from "../src/server/guild/mission";
import { memberBattleProfile } from "../src/Data/mission";
import { missionPlan } from "../src/Data/mission";
import { assessMission } from "../src/Data/mission";
import {
  assignmentMoodGain,
  assignmentTrust,
  underRankAssignments,
} from "../src/Data/questBalance";
import { isLocalRequest } from "../src/Data/localRequests";
import { moodPerformance, recoverMood } from "../src/Data/memberCondition";
import type {
  GuildNotice,
  GuildState,
  GuildRequest,
  Expedition,
} from "../src/Types/guild";

function player() {
  let state = {
    ...normalizeWorld(createGuildStart(416), 416),
    notice: null as GuildNotice | null,
  };
  state.gold = 100_000;
  state.eventSystem!.schedulingEnabled = false;
  const rules = guildRules(
    () => state,
    (update) => {
      state = { ...state, ...update };
    },
  );
  return {
    get: () => state,
    rules,
    day: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, 416), notice: state.notice };
      return state;
    },
  };
}

test("thirty days of healthy standby recover mood to comfort without punishing reserve members", () => {
  const p = player(),
    member = p.get().members[0];
  Object.assign(member, { mood: 50, fatigue: 60, idleDays: 20, trust: 80 });
  const other = p.get().members[1];
  other.mood = 90;
  for (let day = 0; day < 30; day++) p.day();
  const current = p.get().members[0];
  assert.equal(current.mood, 75);
  assert.equal(current.trust, 80);
  assert.equal(current.fatigue, 0);
  assert.equal(current.status, "ready");
  assert.equal(current.activity, "On standby at the guild");
  assert.equal(p.get().members[1].mood, 90);
});

test("scheduled rest recovers stamina faster but cannot farm high mood or lower an existing high mood", () => {
  const p = player(),
    id = p.get().members[0].id;
  Object.assign(p.get().members[0], { mood: 70, fatigue: 80 });
  p.rules.rest(id);
  p.day();
  assert.equal(p.get().members[0].fatigue, 40);
  assert.equal(p.get().members[0].mood, 73);
  for (let n = 0; n < 5; n++) {
    p.rules.rest(id);
    p.day();
  }
  assert.equal(p.get().members[0].mood, 75);
  p.get().members[0].mood = 90;
  p.rules.rest(id);
  p.day();
  assert.equal(p.get().members[0].mood, 90);
  assert.equal(recoverMood(84, 3, 85), 85);
  assert.equal(recoverMood(96, 3, 85), 96);
});

test("only unattended care loses daily mood and trust; active treatment protects the patient", () => {
  const p = player();
  Object.assign(p.get().members[0], {
    mood: 80,
    trust: 80,
    injury: "Untreated wound",
    health: 60,
  });
  Object.assign(p.get().members[1], {
    mood: 80,
    trust: 80,
    status: "treatment",
    injury: "Under care",
    health: 50,
    availableDay: p.get().day + 2,
  });
  p.day();
  assert.equal(p.get().members[0].mood, 78);
  assert.equal(p.get().members[0].trust, 79);
  assert.equal(p.get().members[1].mood, 80);
  assert.equal(p.get().members[1].trust, 80);
  p.day();
  assert.equal(p.get().members[1].mood, 83);
  assert.equal(p.get().members[1].health, 100);
  assert.equal(p.get().members[1].injury, undefined);
  Object.assign(p.get().members[0], {
    mood: 60,
    trust: 80,
    injury: undefined,
    health: 60,
  });
  p.day();
  assert.equal(
    p.get().members[0].mood,
    58,
    "poor health still needs care even without a wound label",
  );
});

test("unpaid upkeep prevents passive mood recovery and does not affect fallen members", () => {
  const p = player();
  p.get().gold = 0;
  for (const member of p.get().members)
    Object.assign(member, { mood: 50, trust: 80 });
  const fallen = p.get().members[2];
  Object.assign(fallen, { status: "dead", health: 0 });
  p.rules.rest(p.get().members[1].id);
  p.day();
  assert.equal(p.get().members[0].mood, 47);
  assert.equal(
    p.get().members[1].mood,
    47,
    "rest does not offset unpaid needs",
  );
  assert.equal(p.get().members[0].trust, 79);
  assert.equal(p.get().members[2].mood, 50);
  assert.equal(p.get().members[2].trust, 80);
});

test("routine success does not farm mood; senior trust falls only after repeated under-rank work", () => {
  const p = player();
  const id = p.get().members[0].id;
  Object.assign(p.get().members[0], { mood: 80, trust: 80, rank: 3 });
  const original = structuredClone(p.get().requests.find(isLocalRequest)!);
  function work(rank = "I") {
    const request: GuildRequest = {
      ...original,
      id: `local-mood-${p.get().day}`,
      rank,
      status: "open",
      postedDay: p.get().day,
      recommended: 0,
    };
    p.get().requests.push(request);
    assert.equal(
      p.rules.dispatch(request.id, [id]),
      true,
      p.get().notice?.text,
    );
    p.day();
    assert.equal(p.get().expeditions.at(-1)?.outcome, "success");
  }
  work();
  assert.equal(p.get().members[0].trust, 81);
  assert.equal(p.get().members[0].underRankAssignments, 1);
  work();
  assert.equal(p.get().members[0].trust, 82);
  work();
  assert.equal(p.get().members[0].trust, 80);
  assert.equal(p.get().members[0].underRankAssignments, 3);
  assert.equal(p.get().members[0].mood, 80);
  const event = {
    ...original,
    eventId: "emergency",
    eventPriority: "low" as const,
  };
  assert.equal(assignmentTrust(p.get().members[0], event, true), 1);
  assert.equal(underRankAssignments(p.get().members[0], event), 3);
  assert.equal(assignmentMoodGain(p.get().members[0], event), 2);
  work("III");
  assert.equal(p.get().members[0].underRankAssignments, 0);
  work();
  assert.equal(p.get().members[0].underRankAssignments, 1);
  assert.equal(p.get().members[0].trust, 82);
});

test("cancelled work never increments a senior's repetition count or gives a mood reward", () => {
  const p = player(),
    member = p.get().members[0];
  Object.assign(member, {
    mood: 80,
    trust: 80,
    rank: 3,
    underRankAssignments: 2,
  });
  const request = p.get().requests.find(isLocalRequest)!;
  assert.equal(p.rules.dispatch(request.id, [member.id]), true);
  const expedition = p.get().expeditions.at(-1)!;
  Object.assign(expedition, {
    outcome: "cancelled",
    objectiveResolvedDay: p.get().day + 1,
    returnDay: p.get().day + 1,
  });
  p.day();
  assert.equal(p.get().members[0].mood, 80);
  assert.equal(p.get().members[0].trust, 80);
  assert.equal(p.get().members[0].underRankAssignments, 2);
});

test("injury and a fallen teammate can outweigh success; trauma is applied only once", () => {
  const p = player(),
    state: GuildState = p.get();
  const [fallen, survivor] = state.members;
  for (const member of [fallen, survivor])
    Object.assign(member, { mood: 80, fatigue: 0, status: "expedition" });
  const request = state.requests.find(isLocalRequest)!;
  const plan = missionPlan(
    assessMission([fallen, survivor], request, state.equipment, "determined"),
  );
  plan.canComplete = true;
  plan.likelySuccess = true;
  plan.risks = [
    {
      memberId: fallen.id,
      canReach: true,
      healthLoss: 100,
      deathChance: 1,
      critical: true,
    },
    {
      memberId: survivor.id,
      canReach: true,
      healthLoss: 40,
      deathChance: 0,
      critical: true,
    },
  ];
  const expedition: Expedition = {
    id: "mood-casualty",
    requestId: request.id,
    memberIds: [fallen.id, survivor.id],
    departedDay: state.day,
    returnDay: state.day + 1,
    readiness: 100,
    mission: plan,
    status: "active",
  };
  assert.equal(
    resolveMissionOutcome(state, expedition, request, state.day + 1),
    true,
  );
  assert.equal(fallen.status, "dead");
  assert.equal(
    survivor.mood,
    70,
    "severe injury −4 and fallen teammate −6 despite completing the objective",
  );
  resolveMissionOutcome(state, expedition, request, state.day + 1);
  assert.equal(survivor.mood, 70);
  assert.equal(fallen.mood, 80);
});

test("comfortable mood gives normal combat output and exceptional mood is a small capped bonus", () => {
  const member = player().get().members[0];
  member.attributes.strength = 15;
  const low = memberBattleProfile({ ...member, mood: 20 }).stats;
  const comfortable = memberBattleProfile({ ...member, mood: 75 }).stats;
  const high = memberBattleProfile({ ...member, mood: 100 }).stats;
  assert.equal(moodPerformance(75), 1);
  assert.equal(moodPerformance(100), 1.03);
  assert.ok(low.attack < comfortable.attack);
  assert.ok(high.attack >= comfortable.attack);
  assert.ok(high.attack <= Math.ceil(comfortable.attack * 1.03));
});
