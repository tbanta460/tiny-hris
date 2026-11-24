import assert from "node:assert/strict";
import test from "node:test";
import {
  createGuildStart,
  createGuildPrototype,
} from "./fixtures/experiencedGuild";
import { normalizeWorld } from "../src/server/guild/world";
import { guildRules } from "../src/server/guild/rules";
import { initializeMemberSystems } from "../src/server/guild/memberSystems";
import {
  allocateLoot,
  buyMemberEquipment,
  equipMemberItem,
} from "../src/server/guild/memberEquipment";
import {
  memberBattleProfile,
  assessMission,
  recommendTeam,
} from "../src/Data/mission";
import { adventurerBattleStats } from "../src/Data/monsters";
import {
  equipmentOwner,
  equipmentSummary,
  makeEquipment,
} from "../src/Data/equipment";
import {
  addCertification,
  addLevelExperience,
  certificationReward,
  rankProgress,
  teamCertified,
} from "../src/Data/memberProgression";
import { trainingPreview } from "../src/Data/education";
import { teamReadiness } from "../src/Data/guildPrototype";
import { parseGuildMutation } from "../src/server/guild/commands";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { Adventurer, GuildNotice, GuildRequest } from "../src/Types/guild";

function player() {
  let state = {
    ...normalizeWorld(createGuildStart(), 77),
    notice: null as GuildNotice | null,
  };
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
      state = { ...normalizeWorld(state, 77), notice: state.notice };
      return state;
    },
  };
}
const hero = (): Adventurer => ({
  ...structuredClone(createGuildStart().members[0]),
  skills: [],
  level: 1,
  mood: 100,
  fatigue: 0,
  health: 100,
  status: "ready",
  rank: 1,
  xp: 0,
  rankXp: 0,
  trainingRankXp: 0,
  attributes: {
    strength: 40,
    agility: 40,
    vitality: 40,
    intelligence: 40,
    willpower: 40,
    perception: 40,
  },
});
const request = (): GuildRequest => ({
  ...createGuildStart().requests[0],
  recommended: 50,
});

test("rank never changes combat stats, healing or risk; level still grows combat stats", () => {
  const low = hero();
  low.job = "Priest";
  const high = { ...low, rank: 5 };
  assert.deepEqual(adventurerBattleStats(low), adventurerBattleStats(high));
  const fight = {
    ...request(),
    eventId: "attack",
    encounter: { monsterId: "thorn-wolf", count: 4 },
  };
  assert.deepEqual(assessMission([low], fight), assessMission([high], fight));
  const leveled = adventurerBattleStats({ ...low, level: 10 });
  const before = adventurerBattleStats(low);
  for (const stat of Object.keys(before) as (keyof typeof before)[])
    assert.ok(leveled[stat] > before[stat]);
});

test("gear applies effective attributes then direct stats once, and inventory items have no effect", () => {
  const member = hero();
  member.mood = 75;
  member.job = "Warrior";
  const sword = {
    ...makeEquipment("sword", "test-sword", member.id),
    holderId: member.id,
  };
  const base = adventurerBattleStats({
    ...member,
    attributes: { ...member.attributes, strength: 41 },
  });
  const before = structuredClone(member);
  assert.equal(
    memberBattleProfile(member, [sword]).stats.attack,
    base.attack + 6,
  );
  assert.equal(
    memberBattleProfile(member, [sword]).stats.attack,
    base.attack + 6,
  );
  assert.match(equipmentSummary(sword), /Attack \+6/);
  assert.match(equipmentSummary(sword), /Strength \+1/);
  assert.deepEqual(
    memberBattleProfile(member, [{ ...sword, holderId: undefined }]).stats,
    memberBattleProfile(member).stats,
  );
  assert.deepEqual(
    memberBattleProfile(member, [{ ...sword, ownerId: "other" }]).stats,
    memberBattleProfile(member).stats,
  );
  assert.deepEqual(member, before);
});

test("attack techniques preserve base stats and task passives have non-stacking effects", () => {
  const member = hero();
  const before = memberBattleProfile(member).stats.attack;
  assert.equal(
    memberBattleProfile({
      ...member,
      skills: ["Precision Shot", "Precision Shot"],
    }).stats.attack,
    before,
  );
  const scout = { ...member, skills: ["Forest Tracking"] };
  assert.ok(
    teamReadiness([scout], { ...request(), kind: "exploration" }) >
      teamReadiness([member], { ...request(), kind: "exploration" }),
  );
});

test("task-specific attributes, not arbitrary job core, drive non-combat readiness", () => {
  const weak = hero();
  weak.job = "Warrior";
  const perceptive = {
    ...weak,
    attributes: { ...weak.attributes, perception: 90 },
  };
  const strong = { ...weak, attributes: { ...weak.attributes, strength: 90 } };
  const investigation = {
    ...request(),
    epidemicAction: "investigate" as const,
  };
  assert.ok(
    teamReadiness([perceptive], investigation) >
      teamReadiness([strong], investigation),
  );
  const care = { ...request(), epidemicAction: "care" as const };
  const educated = {
    ...weak,
    attributes: { ...weak.attributes, intelligence: 90 },
  };
  assert.ok(teamReadiness([educated], care) > teamReadiness([strong], care));
});

test("ordinary work needs a certified leader; event work remains open to low ranks", () => {
  const p = player();
  const work = p.get().requests[0];
  work.rank = "III";
  assert.equal(p.rules.dispatch(work.id, ["lyra"]), false);
  assert.equal(work.status, "open");
  assert.ok(
    !teamCertified([p.get().members.find((m) => m.id === "lyra")!], work),
  );
  const rowan = p.get().members.find((m) => m.id === "rowan")!;
  rowan.rank = 3;
  assert.equal(p.rules.dispatch(work.id, ["lyra", "rowan"]), true);
  assert.ok(
    recommendTeam([hero()], { ...request(), rank: "V", eventId: "event" })
      .length,
  );
  assert.deepEqual(recommendTeam([hero()], { ...request(), rank: "V" }), []);
});

test("certification uses fieldwork and a capped educational contribution, independently of level", () => {
  let member = hero();
  for (let i = 0; i < 20; i++) member = addCertification(member, 8, true);
  assert.equal(rankProgress(member), 30);
  assert.equal(member.trainingRankXp, 30);
  assert.equal(member.level, 1);
  member = addCertification(member, 70);
  assert.equal(rankProgress(member), 100);
  assert.equal(member.rank, 1);
  assert.ok(
    certificationReward({ ...member, rank: 4 }, request()) <
      certificationReward({ ...member, rank: 1 }, request()),
  );
  assert.ok(
    certificationReward(member, {
      ...request(),
      eventId: "a",
      eventPriority: "high",
    }) >
      certificationReward(member, {
        ...request(),
        eventId: "a",
        eventPriority: "low",
      }),
  );
  const leveled = addLevelExperience(member, 250);
  assert.equal(leveled.level, 3);
  assert.equal(rankProgress(leveled), 100);
});

test("training duration, gains, diminishing returns and fees are deterministic before enrollment", () => {
  const member = hero();
  const academy = { ...createGuildStart().institutions[0], relationship: 60 };
  const short = trainingPreview(
    member,
    { program: "short", attributes: ["strength"] },
    academy,
    1,
  )!;
  const intensive = trainingPreview(
    member,
    { program: "intensive", attributes: ["strength"] },
    academy,
    1,
  )!;
  const two = trainingPreview(
    member,
    { program: "combined", attributes: ["strength", "vitality"] },
    academy,
    1,
  )!;
  const three = trainingPreview(
    member,
    { program: "combined", attributes: ["strength", "vitality", "agility"] },
    academy,
    1,
  )!;
  assert.equal(short.endDay, 3);
  assert.equal(short.gains.strength, 2);
  assert.equal(intensive.endDay, 5);
  assert.equal(intensive.gains.strength, 5);
  assert.equal(two.endDay, 6);
  assert.equal(three.endDay, 8);
  assert.ok(two.cost < three.cost);
  const high = trainingPreview(
    { ...member, attributes: { ...member.attributes, strength: 90 } },
    { program: "intensive", attributes: ["strength"] },
    academy,
    1,
  )!;
  assert.ok(high.gains.strength! < intensive.gains.strength!);
  assert.equal(
    trainingPreview(
      member,
      { program: "short", attributes: ["strength", "vitality"] },
      academy,
      1,
    ),
    null,
  );
  assert.equal(
    trainingPreview(
      member,
      { program: "combined", attributes: ["strength", "strength"] },
      academy,
      1,
    ),
    null,
  );
});

test("education changes only selected base attributes exactly once, blocks dispatch, and preserves condition", () => {
  const p = player();
  p.get().gold = 10000;
  const member = p.get().members.find((m) => m.id === "rowan")!;
  const before = { ...member.attributes };
  const gold = p.get().gold;
  assert.equal(p.rules.schedule(member.id, "solmere"), false);
  assert.equal(p.get().gold, gold);
  assert.equal(
    p.rules.schedule(member.id, "solmere", {
      program: "combined",
      attributes: ["strength", "vitality"],
    }),
    true,
  );
  const training = p.get().members.find((m) => m.id === member.id)!.training!;
  assert.equal(p.get().gold, gold - training.cost);
  assert.equal(p.rules.dispatch(p.get().requests[0].id, [member.id]), false);
  while (p.get().day < training.endDay - 1) p.day();
  assert.deepEqual(
    p.get().members.find((m) => m.id === member.id)!.attributes,
    before,
  );
  p.day();
  const graduated = p.get().members.find((m) => m.id === member.id)!;
  assert.equal(graduated.status, "ready");
  assert.equal(
    graduated.attributes.strength,
    before.strength + training.gains.strength!,
  );
  assert.equal(
    graduated.attributes.vitality,
    before.vitality + training.gains.vitality!,
  );
  assert.equal(graduated.attributes.intelligence, before.intelligence);
  const after = { ...graduated.attributes };
  p.day();
  assert.deepEqual(
    p.get().members.find((m) => m.id === member.id)!.attributes,
    after,
  );
});

test("exams require field competence and change certification only, with no combat boost", () => {
  const p = player();
  p.get().gold = 10000;
  const member = p.get().members.find((m) => m.id === "rowan")!;
  member.xp = member.rankXp = 100;
  member.trainingRankXp = 30;
  const before = memberBattleProfile(member, p.get().equipment).stats;
  assert.equal(p.rules.examine(member.id), true);
  const passed = p.get().members.find((m) => m.id === member.id)!;
  assert.equal(passed.rank, member.rank + 1);
  assert.equal(rankProgress(passed), 0);
  assert.equal(passed.trainingRankXp, 0);
  assert.equal(passed.level, member.level);
  // An exam lifts mood; compare the same condition to isolate certification.
  assert.deepEqual(
    memberBattleProfile({ ...passed, mood: member.mood }, p.get().equipment)
      .stats,
    before,
  );
});

test("buying transfers actual money and ownership; duplicate purchases and borrowing are rejected", () => {
  const state = createGuildStart();
  const member = state.members.find((m) => m.id === "lyra")!;
  member.gold = 150;
  const gold = state.gold;
  assert.equal(buyMemberEquipment(state, "staff", member.id), null);
  assert.equal(member.gold, 30);
  assert.equal(state.gold, gold + 120);
  const item = state.equipment.find((i) => i.id === "staff")!;
  assert.equal(item.ownerId, member.id);
  assert.ok(buyMemberEquipment(state, item.id, member.id));
  assert.equal(member.gold, 30);
  assert.ok(equipMemberItem(state, item.id, "mira"));
  assert.equal(equipMemberItem(state, item.id, member.id), null);
  assert.equal(
    state.equipment.filter(
      (i) => i.holderId === member.id && i.slot === "weapon",
    ).length,
    1,
  );
  assert.equal(equipMemberItem(state, item.id), null);
  assert.equal(item.holderId, undefined);
  assert.equal(item.ownerId, member.id);
  assert.ok(equipMemberItem(state, "armor", member.id));
});

test("rewards split conservatively at return, loot is allocated once and completion cannot pay twice", () => {
  const p = player();
  const member = p.get().members.find((m) => m.id === "elara")!;
  const work = p.get().requests.find((r) => r.id === "local-herbs-1")!;
  work.reward = 180;
  work.equipmentRewards = [{ templateId: "armor" }];
  const wallet = member.gold!;
  assert.equal(p.rules.dispatch(work.id, [member.id]), true);
  assert.equal(p.get().loot?.length, 0);
  const returnDay = p.get().expeditions[0].returnDay;
  while (p.get().day < returnDay) p.day();
  const returned = p.get().members.find((m) => m.id === member.id)!;
  assert.equal(returned.gold, wallet + 54);
  assert.equal(returned.level, member.level);
  assert.ok(returned.levelXp! > 0);
  const report = p
    .get()
    .reports.find((r) => r.id === `report-${p.get().expeditions[0].id}`)!;
  assert.equal(report.gold, 126);
  const loot = p.get().loot![0];
  assert.equal(loot.itemIds.length, 1);
  const item = p.get().equipment.find((i) => i.id === loot.itemIds[0])!;
  assert.ok(buyMemberEquipment(p.get(), item.id, member.id));
  assert.ok(allocateLoot(p.get(), loot.id, item.id, "rowan"));
  assert.equal(p.rules.claimLoot(loot.id, item.id, member.id), true);
  assert.equal(
    equipmentOwner(p.get().equipment.find((i) => i.id === item.id)!),
    member.id,
  );
  assert.equal(p.rules.claimLoot(loot.id, item.id, member.id), false);
  p.day();
  assert.equal(
    p.get().members.find((m) => m.id === member.id)!.gold,
    wallet + 54,
  );
});

test("old saves migrate idempotently without resetting world progress or reclaiming personal items", () => {
  const old = createGuildPrototype();
  const original = structuredClone(old);
  const first = initializeMemberSystems(old);
  assert.equal(first.day, original.day);
  assert.equal(first.gold, original.gold);
  assert.deepEqual(first.world, original.world);
  assert.equal(first.equipment.find((i) => i.id === "bow")!.ownerId, "elara");
  assert.equal(first.members[0].rankXp, original.members[0].xp);
  assert.equal(
    first.members.find((m) => m.id === "lyra")!.training!.endDay,
    20,
  );
  const second = initializeMemberSystems(first);
  assert.deepEqual(second, first);
  const weapon = first.equipment.find((i) => i.id === "bow")!;
  weapon.holderId = undefined;
  assert.equal(
    initializeMemberSystems(first).equipment.find((i) => i.id === "bow")!
      .ownerId,
    "elara",
  );
});

test("command validation rejects forged training rewards and malformed selections", () => {
  const parse = (command: unknown[]) =>
    parseGuildMutation({ revision: 0, command });
  assert.equal(
    parse([
      "schedule",
      "rowan",
      "solmere",
      { program: "intensive", attributes: ["strength", "vitality"] },
    ]),
    null,
  );
  assert.equal(
    parse([
      "schedule",
      "rowan",
      "solmere",
      { program: "short", attributes: ["health"] },
    ]),
    null,
  );
  assert.equal(parse(["buyEquipment", "staff", "lyra", -100]), null);
  assert.ok(
    parse([
      "schedule",
      "rowan",
      "solmere",
      {
        program: "short",
        attributes: ["strength"],
        gains: { strength: 999 },
        cost: 0,
      },
    ]),
  );
  // Extra client fields are ignored; the server computes a fresh, bounded snapshot.
});

test("education, wallets and ownership survive reload; stale writes cannot purchase twice", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "member-reload", createGuildStart());
    const enrolled = await updateGuildSave(db, "member-reload", 0, [
      "schedule",
      "rowan",
      "solmere",
      { program: "short", attributes: ["strength"] },
    ]);
    assert.ok(enrolled!.ok);
    const bought = await updateGuildSave(db, "member-reload", 1, [
      "buyEquipment",
      "staff",
      "lyra",
    ]);
    assert.ok(bought!.ok);
    const stale = await updateGuildSave(db, "member-reload", 1, [
      "buyEquipment",
      "armor",
      "lyra",
    ]);
    assert.ok(stale && !stale.ok && "conflict" in stale);
    const saved = await getGuildSave(db, "member-reload");
    assert.deepEqual(
      saved.state.members.find((m) => m.id === "rowan")!.training,
      enrolled!.state.members.find((m) => m.id === "rowan")!.training,
    );
    assert.equal(
      saved.state.equipment.find((i) => i.id === "staff")!.ownerId,
      "lyra",
    );
    assert.equal(saved.state.members.find((m) => m.id === "lyra")!.gold, 0);
    const tomorrow = await updateGuildSave(db, "member-reload", 2, ["nextDay"]);
    assert.ok(tomorrow!.ok);
  } finally {
    await db.close();
  }
});
