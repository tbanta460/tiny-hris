import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { refreshLocalRequests } from "../src/Data/localRequests";
import { taskProfile } from "../src/Data/guildPrototype";
import { assessMission, recommendTeam } from "../src/Data/mission";
import type { Adventurer, GuildRequest } from "../src/Types/guild";
import { assignmentOptions } from "../src/Data/tactics";
import type { MissionOptions } from "../src/Types/mission";

function member(job: Adventurer["job"], id: string): Adventurer {
  return {
    ...structuredClone(createGuildStart(41).members[0]),
    id,
    job,
    name: id,
    status: "ready",
    injury: undefined,
    death: undefined,
    health: 100,
    mood: 75,
    fatigue: 0,
    rank: 1,
    level: 1,
    skills: [],
    skillSystemVersion: 1,
    equippedSkills: { active: [], passive: [] },
    attributes: {
      strength: 2,
      vitality: 2,
      agility: 2,
      perception: 2,
      intelligence: 2,
      willpower: 2,
    },
  };
}
const requests = refreshLocalRequests([], 1);
const request = (key: string) =>
  structuredClone(requests.find((r) => r.id.startsWith(`local-${key}-`))!);

test("ordinary requests recommend abilities instead of a fixed Archer label", () => {
  for (const request of requests)
    assert.deepEqual(assessMission([], request).recommendations, []);
  assert.deepEqual(Object.keys(taskProfile(request("lost-cat")).weights), [
    "agility",
    "perception",
  ]);
  assert.deepEqual(Object.keys(taskProfile(request("materials")).weights), [
    "strength",
    "vitality",
  ]);
  assert.deepEqual(Object.keys(taskProfile(request("herbs")).weights), [
    "perception",
    "intelligence",
    "agility",
  ]);
});

test("the suggested member follows each task's real attributes regardless of job or roster order", () => {
  const archer = member("Archer", "first-archer"),
    warrior = member("Warrior", "strong-worker"),
    mage = member("Mage", "herbalist"),
    priest = member("Priest", "quick-searcher");
  Object.assign(warrior.attributes, { strength: 6, vitality: 6 });
  Object.assign(mage.attributes, { intelligence: 6, perception: 6 });
  Object.assign(priest.attributes, { agility: 6, perception: 5 });
  const roster = [archer, warrior, mage, priest];
  assert.deepEqual(recommendTeam(roster, request("materials")), [warrior.id]);
  assert.deepEqual(recommendTeam(roster, request("herbs")), [mage.id]);
  assert.deepEqual(recommendTeam(roster, request("lost-cat")), [priest.id]);
  assert.deepEqual(recommendTeam([...roster].reverse(), request("materials")), [
    warrior.id,
  ]);
});

test("ties prefer fit members and avoid repeated under-rank work without overriding certification", () => {
  const senior = {
    ...member("Archer", "senior"),
    rank: 3,
    underRankAssignments: 2,
  };
  const novice = member("Warrior", "novice");
  assert.deepEqual(recommendTeam([senior, novice], request("materials")), [
    novice.id,
  ]);
  assert.deepEqual(
    recommendTeam([senior, novice], { ...request("materials"), rank: "III" }),
    [senior.id],
  );
  assert.deepEqual(
    recommendTeam(
      [{ ...novice, id: "tired", fatigue: 50 }, novice],
      request("lost-cat"),
    ),
    [novice.id],
  );
  assert.deepEqual(
    recommendTeam(
      [
        { ...senior, status: "expedition" },
        { ...novice, injury: "Wound" },
      ],
      request("herbs"),
    ),
    [],
  );
});

test("relevant equipped task skills influence recommendations while unequipped skills do not", () => {
  const first = member("Warrior", "first");
  const trained = {
    ...member("Warrior", "trained"),
    skills: ["caravan-guard"],
    equippedSkills: { active: [], passive: ["caravan-guard"] },
  };
  assert.deepEqual(recommendTeam([first, trained], request("materials")), [
    trained.id,
  ]);
  assert.deepEqual(
    recommendTeam(
      [first, { ...trained, equippedSkills: { active: [], passive: [] } }],
      request("materials"),
    ),
    [first.id],
  );
});

test("combat and specialist event recommendations retain their actual requirements", () => {
  const encounter: GuildRequest = {
    ...request("materials"),
    kind: "hunt",
    encounter: { monsterId: "harpy", count: 1 },
  };
  assert.ok(
    assessMission([], encounter).recommendations.some(
      (r) => r.job === "Archer",
    ),
  );
  const purify: GuildRequest = {
    ...request("herbs"),
    epidemicAction: "purify",
    eventPriority: "high",
  };
  assert.ok(
    assessMission([], purify).recommendations.some((r) => r.job === "Mage"),
  );
  assert.equal(
    assessMission([member("Mage", "untrained")], purify).canComplete,
    false,
  );
});

test("safe small errands do not enumerate larger teams once a minimal successful team exists", () => {
  let attributeReads = 0;
  const roster = Array.from({ length: 40 }, (_, i) => {
    const entry = member("Warrior", `member-${i}`),
      attributes = entry.attributes;
    Object.defineProperty(entry, "attributes", {
      enumerable: true,
      get: () => {
        attributeReads++;
        return attributes;
      },
    });
    return entry;
  });
  assert.equal(recommendTeam(roster, request("materials")).length, 1);
  assert.ok(
    attributeReads < 1200,
    `Expected bounded candidate evaluation, received ${attributeReads} attribute reads`,
  );
});

test("a fixed catalog size does not override an actually sufficient smaller team", () => {
  const worker = member("Warrior", "worker");
  const task = { ...request("materials"), suggestedTeamSize: 4 };
  const ids = recommendTeam([worker], task);
  assert.deepEqual(ids, [worker.id]);
  const outcome = assessMission([worker], task);
  assert.ok(outcome.canComplete && outcome.likelySuccess);
  assert.equal(outcome.injuryRisk, "none");
});

test("automatic teams assess the exact preset and manual skills used after selection", () => {
  const first = member("Mage", "first");
  first.skills = ["arcane-bolt", "spell-interrupt", "greater-purification"];
  first.equippedSkills = { active: ["greater-purification"], passive: [] };
  Object.assign(first.attributes, { intelligence: 6, willpower: 6 });
  const second = member("Mage", "second");
  second.skills = ["greater-purification"];
  second.equippedSkills = { active: ["greater-purification"], passive: [] };
  const task: GuildRequest = {
    ...request("herbs"),
    epidemicAction: "purify",
    eventPriority: "medium",
  };
  const preset: MissionOptions = { tactics: "balanced", activeSkills: {} };
  // The first member's preset replaces purification with attack/protection skills.
  assert.equal(
    assessMission(
      [first],
      task,
      [],
      "safe",
      undefined,
      assignmentOptions([first], preset),
    ).canComplete,
    false,
  );
  assert.deepEqual(recommendTeam([first, second], task, [], "safe", preset), [
    second.id,
  ]);
  const manual: MissionOptions = {
    tactics: "balanced",
    activeSkills: { [first.id]: ["greater-purification"] },
  };
  const ids = recommendTeam([first, second], task, [], "safe", manual);
  assert.deepEqual(ids, [first.id]);
  const selected = [first, second].filter((member) => ids.includes(member.id));
  assert.ok(
    assessMission(
      selected,
      task,
      [],
      "safe",
      undefined,
      assignmentOptions(selected, manual),
    ).likelySuccess,
  );
  assert.deepEqual(first.equippedSkills.active, ["greater-purification"]);
});
