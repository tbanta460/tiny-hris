import assert from "node:assert/strict";
import test from "node:test";
import {
  assessMission,
  memberBattleProfile,
  recommendTeam,
} from "../src/Data/mission";
import { monsterById } from "../src/Data/monsters";
import { canDeploy, dailyUpkeep } from "../src/Data/guildPrototype";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { triggerMonsterAttack } from "../src/server/guild/monsterAttack";
import { guildRules } from "../src/server/guild/rules";
import { parseGuildMutation } from "../src/server/guild/commands";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type {
  Adventurer,
  GuildEquipment,
  GuildNotice,
  GuildRequest,
} from "../src/Types/guild";
import type { MissionStance } from "../src/Types/mission";

function member(
  job: Adventurer["job"],
  value = 60,
  id: string = job,
): Adventurer {
  const base = structuredClone(createGuildStart().members[0]);
  return {
    ...base,
    id,
    job,
    rank: 1,
    level: 1,
    health: 100,
    mood: 100,
    fatigue: 0,
    injury: undefined,
    status: "ready",
    attributes: {
      strength: value,
      agility: value,
      vitality: value,
      intelligence: value,
      willpower: value,
      perception: value,
    },
  };
}
function job(monsterId = "thorn-wolf", count = 2): GuildRequest {
  return {
    id: "mission-test",
    title: "Pembasmian uji",
    kind: "hunt",
    rank: "I",
    location: "Alderfall",
    locationId: "alderfall",
    siteId: "west-fields",
    issuer: "Petugas",
    description: "Uji",
    briefing: "Uji",
    reward: 100,
    cost: 0,
    recommended: 30,
    partySize: 1,
    duration: 3,
    workDays: 1,
    traits: [],
    postedDay: 1,
    status: "open",
    threatReduction: 0,
    encounter: { monsterId, count },
  };
}
function player(seed = 77) {
  let state = {
    ...normalizeWorld(createGuildStart(), seed),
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
    state: () => state,
    rules,
    day: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, seed), notice: state.notice };
      return state;
    },
    dispatch: (
      id: string,
      members: string[],
      stance: MissionStance = "safe",
    ) => {
      assert.equal(
        rules.dispatch(id, members, stance),
        true,
        state.notice?.text,
      );
    },
  };
}

test("high melee stats cannot reach flying targets; power and survivability do not grant range", () => {
  const team = [member("Warrior", 1000, "one"), member("Warrior", 1000, "two")];
  const result = assessMission(team, job("spore-moth"));
  assert.equal(result.canComplete, false);
  assert.equal(result.likelySuccess, false);
  assert.equal(result.reachCount, 0);
  assert.equal(result.deathRisk, "none");
  assert.ok(result.risks.every((risk) => risk.healthLoss <= 2));
  const ground = assessMission(team, job());
  assert.equal(ground.likelySuccess, true);
});

test("archer outranges mage; only reachable attackers contribute, unless an explicit grounding ability exists", () => {
  const moth = monsterById("spore-moth")!;
  const original = structuredClone(moth);
  try {
    moth.combat.distance = 30;
    assert.equal(
      assessMission([member("Mage", 1000)], job("spore-moth")).canComplete,
      false,
    );
    assert.equal(
      assessMission([member("Archer", 1000)], job("spore-moth")).likelySuccess,
      true,
    );
    const warrior = member("Warrior", 1000, "guard");
    const weakArcher = member("Archer", 1, "scout");
    weakArcher.attributes.vitality = 1000;
    const partial = assessMission([warrior, weakArcher], job("spore-moth", 10));
    assert.equal(partial.reachCount, 1);
    assert.equal(partial.likelySuccess, false);
    const equipment: GuildEquipment[] = [
      {
        id: "net",
        name: "Jaring penarik",
        type: "Tool",
        rarity: "Common",
        condition: 100,
        bonus: "Menurunkan target",
        holderId: "guard",
        combat: { capabilities: { groundingRange: 35 } },
      },
    ];
    assert.equal(
      assessMission([warrior], job("spore-moth"), equipment).likelySuccess,
      true,
    );
    assert.equal(
      assessMission([warrior], job("spore-moth"), [
        { ...equipment[0], condition: 0 },
      ]).canComplete,
      false,
    );
  } finally {
    Object.assign(moth, original);
  }
});

test("real stats and stance change injuries and death risk; routine outbreak work recommends support", () => {
  const weak = [member("Warrior", 1), member("Archer", 1)];
  const dangerous = job("ruin-golem", 10);
  const safe = assessMission(weak, dangerous, [], "safe");
  const determined = assessMission(weak, dangerous, [], "determined");
  assert.equal(safe.likelySuccess, false);
  assert.ok(determined.risks[0].deathChance > safe.risks[0].deathChance);
  const strong = assessMission([member("Warrior", 20)], job("granary-rat", 1));
  assert.equal(
    assessMission([member("Warrior", 1000)], dangerous).likelySuccess,
    false,
  );
  assert.equal(strong.likelySuccess, true);
  assert.equal(strong.deathRisk, "none");
  assert.ok(strong.recommendations.every((item) => item.rank === undefined));
  const outbreak = {
    ...job(),
    encounter: undefined,
    epidemicAction: "purify" as const,
    eventPriority: "high" as const,
  };
  const advice = assessMission([member("Priest"), member("Mage")], outbreak);
  assert.ok(advice.recommendations.some((item) => item.job === "Priest"));
  assert.ok(advice.recommendations.some((item) => item.job === "Mage"));
  assert.equal(advice.deathRisk, "none");
});

test("healing is a stat-driven capability and gear effects do not stack through repeated previews", () => {
  const archer = member("Archer", 50);
  archer.mood = 75;
  const before = structuredClone(archer);
  const equipment: GuildEquipment[] = [
    {
      id: "custom",
      name: "Busur uji",
      type: "Weapon",
      rarity: "Common",
      condition: 50,
      bonus: "Attack +20",
      holderId: archer.id,
      combat: { stats: { attack: 20 } },
    },
  ];
  const base = memberBattleProfile(archer).stats.attack;
  assert.equal(memberBattleProfile(archer, equipment).stats.attack, base + 10);
  assert.equal(memberBattleProfile(archer, equipment).stats.attack, base + 10);
  assert.equal(
    memberBattleProfile(archer, [{ ...equipment[0], lost: true }]).stats.attack,
    base,
  );
  assert.deepEqual(archer, before);
  assert.ok(memberBattleProfile(member("Priest")).capabilities.healing > 0);
  const patient = member("Warrior", 1, "patient");
  const healer = member("Priest", 1, "healer");
  healer.attributes.vitality = 1000;
  healer.attributes.willpower = 200;
  healer.attributes.intelligence = 200;
  const withHealer = assessMission(
    [patient, healer],
    job("thorn-wolf", 3),
    [],
    "determined",
  );
  const withoutHealer = assessMission(
    [patient, { ...healer, combat: { healing: 0 } }],
    job("thorn-wolf", 3),
    [],
    "determined",
  );
  assert.ok(
    withHealer.risks[0].deathChance < withoutHealer.risks[0].deathChance,
  );
});

test("suggested team uses available members and provides reach instead of filling with strong melee", () => {
  const roster = [
    member("Warrior", 1000, "guard"),
    member("Archer", 1000, "scout"),
    { ...member("Priest", 1000, "fallen"), status: "dead" as const, health: 0 },
  ];
  const ids = recommendTeam(roster, job("spore-moth"));
  assert.ok(ids.includes("scout"));
  assert.ok(!ids.includes("fallen"));
  assert.ok(ids.length <= 4);
  assert.equal(
    assessMission(
      roster.filter((entry) => ids.includes(entry.id)),
      job("spore-moth"),
    ).likelySuccess,
    true,
  );
});

test("server rejects invalid stances and a flying attack cannot be cleared by melee or spawn victory remains", () => {
  const p = player();
  triggerMonsterAttack(
    p.state(),
    "alderfall",
    "west-fields",
    "low",
    true,
    "spore-moth",
  );
  const hunt = p.state().requests.find((item) => item.eventAction === "hunt")!;
  const rowan = p.state().members.find((item) => item.id === "rowan")!;
  Object.assign(rowan, member("Warrior", 1000, "rowan"));
  p.dispatch(hunt.id, ["rowan"]);
  assert.equal(p.state().expeditions[0].mission!.canComplete, false);
  p.day();
  p.day();
  assert.equal(p.state().expeditions[0].outcome, "failure");
  assert.ok(p.state().eventSystem!.sites["alderfall/west-fields"].occupiedBy);
  assert.equal(p.state().world.remains.length, 0);
  assert.equal(p.state().eventSystem!.guildXp, 0);
  assert.equal(
    parseGuildMutation({
      revision: 0,
      command: ["dispatch", "x", ["rowan"], "reckless"],
    }),
    null,
  );
  assert.ok(
    parseGuildMutation({ revision: 0, command: ["dispatch", "x", ["rowan"]] }),
  );
  assert.ok(
    parseGuildMutation({
      revision: 0,
      command: ["dispatch", "x", ["rowan"], "safe"],
    }),
  );
});

test("casualties are applied once and fallen members cannot resurrect, cost upkeep, take slots, or reclaim lost gear", () => {
  const p = player();
  p.state().gold = 10000;
  for (const hero of p.state().members)
    Object.assign(hero, member(hero.job, 1, hero.id));
  triggerMonsterAttack(
    p.state(),
    "alderfall",
    "west-fields",
    "high",
    true,
    "ruin-golem",
  );
  const hunt = p.state().requests.find((item) => item.eventAction === "hunt")!;
  p.dispatch(hunt.id, ["elara", "rowan", "lyra", "theo"], "determined");
  const snapshot = structuredClone(p.state().expeditions[0].mission);
  // Later character changes cannot rewrite a stored departure plan.
  p.state().members.find((item) => item.id === "rowan")!.attributes.vitality =
    1000;
  p.day();
  p.day();
  const fallen = p.state().members.filter((item) => item.status === "dead");
  assert.ok(fallen.length > 0);
  assert.deepEqual(p.state().expeditions[0].mission, snapshot);
  const victim = fallen[0];
  const death = structuredClone(victim.death);
  assert.equal(canDeploy(victim), false);
  assert.equal(victim.health, 0);
  assert.equal(
    dailyUpkeep(p.state()),
    (p.state().members.length - fallen.length) * 18,
  );
  assert.equal(p.rules.schedule(victim.id, "whitehaven"), false);
  p.rules.rest(victim.id);
  assert.equal(
    p.state().members.find((item) => item.id === victim.id)!.status,
    "dead",
  );
  assert.equal(p.rules.examine(victim.id), false);
  p.day();
  p.day();
  assert.deepEqual(
    p.state().members.find((item) => item.id === victim.id)!.death,
    death,
  );
  assert.equal(
    p.state().members.find((item) => item.id === victim.id)!.health,
    0,
  );
  assert.equal(
    p
      .state()
      .reports.filter(
        (item) => item.id === `casualties-${p.state().expeditions[0].id}`,
      ).length,
    1,
  );
  for (const item of p
    .state()
    .equipment.filter(
      (item) =>
        item.holderId && fallen.some((hero) => hero.id === item.holderId),
    )) {
    assert.equal(item.lost, true);
    assert.equal(p.rules.equip(item.id), false);
  }
});

test("stance, server plan and casualty records survive save/reload; old expeditions remain compatible", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    await createGuildSave(db, "mission-save");
    const attacked = await updateGuildSave(
      db,
      "mission-save",
      0,
      ["adminAttack", "alderfall", "west-fields", "low", "spore-moth"],
      { allowDebug: true },
    );
    const hunt = attacked!.state.requests.find(
      (item) => item.eventAction === "hunt",
    )!;
    const sent = await updateGuildSave(db, "mission-save", 1, [
      "dispatch",
      hunt.id,
      ["rowan"],
      "balanced",
    ]);
    assert.equal(sent!.ok, true);
    assert.equal(sent!.state.expeditions[0].mission!.stance, "balanced");
    const read = await getGuildSave(db, "mission-save");
    assert.deepEqual(
      read.state.expeditions[0].mission,
      sent!.state.expeditions[0].mission,
    );
    const forged = parseGuildMutation({
      revision: 2,
      command: [
        "dispatch",
        hunt.id,
        ["rowan"],
        "safe",
        { likelySuccess: true },
      ],
    });
    assert.equal(forged, null);
    const old = structuredClone(sent!.state);
    delete old.expeditions[0].mission;
    await createGuildSave(db, "old-expedition", old);
    const migrated = await getGuildSave(db, "old-expedition");
    assert.equal(migrated.state.expeditions[0].mission, undefined);
    const fallen = member("Warrior", 1, "fallen");
    fallen.status = "dead";
    fallen.health = 0;
    fallen.death = {
      day: 2,
      requestId: hunt.id,
      cause: "Fell during an assignment",
    };
    const memorial = normalizeWorld(createGuildStart());
    memorial.members.push(fallen);
    await createGuildSave(db, "memorial-save", memorial);
    const restored = await getGuildSave(db, "memorial-save");
    assert.deepEqual(
      restored.state.members.find((item) => item.id === "fallen")!.death,
      fallen.death,
    );
    const denied = await updateGuildSave(db, "memorial-save", 0, [
      "schedule",
      "fallen",
      "whitehaven",
    ]);
    assert.equal(denied!.ok, false);
    const tomorrow = await updateGuildSave(db, "memorial-save", 0, ["nextDay"]);
    assert.equal(
      tomorrow!.state.members.find((item) => item.id === "fallen")!.status,
      "dead",
    );
  } finally {
    await db.close();
  }
});
