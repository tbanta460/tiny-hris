import test from "node:test";
import assert from "node:assert/strict";
import { veteran, gear } from "./fixtures/endgame";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import {
  enterDungeon,
  advanceDungeonDay,
  rollDungeonDrop,
} from "../src/server/guild/dungeon";
import {
  dungeonFloors,
  dungeonMonster,
  dungeonRequest,
  dungeonJourney,
  previewDungeonPlan,
  validDungeonPlan,
  dungeonDropChances,
  dungeonDailyXp,
  dungeonLootAttempts,
  dungeonLootChance,
  highestDungeonFloor,
  dungeonExplorationFatigue,
} from "../src/Data/dungeon";
import {
  equipmentRarities,
  equipmentPower,
  makeRarityEquipment,
  equipmentSummary,
} from "../src/Data/equipment";
import { assessMission, memberBattleProfile } from "../src/Data/mission";
import { assignmentOptions } from "../src/Data/tactics";
import { parseGuildMutation } from "../src/server/guild/commands";
import { allocateLoot } from "../src/server/guild/memberEquipment";
import { createDatabase } from "../src/server/db";
import { migrations } from "../src/server/db/migrations";
import { seededRandom, seedFromString } from "../src/Data/monsterAttack";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { DungeonGoal, DungeonPlan } from "../src/Types/dungeon";
import type { GuildState } from "../src/Types/guild";

const options = { tactics: "balanced" as const };
function start() {
  const state = normalizeWorld(createGuildStart(41), 41);
  state.members = [
    { ...veteran("Archer"), level: 10, levelXp: 0 },
    { ...veteran("Priest"), level: 10, levelXp: 0 },
  ];
  state.equipment = gear(state.members);
  state.gold = 100000;
  state.eventSystem!.schedulingEnabled = false;
  state.requests = [];
  state.expeditions = [];
  return state;
}
function tick(state: GuildState) {
  const day = state.day + 1;
  return { ...advanceDungeonDay(state, day), day };
}
function finish(state: GuildState) {
  for (
    let i = 0;
    i < 60 && state.dungeon!.runs.some((r) => r.phase !== "completed");
    i++
  )
    state = tick(state);
  assert.ok(state.dungeon!.runs.every((r) => r.phase === "completed"));
  return state;
}
function send(goal: DungeonGoal, days = 5) {
  const s = start();
  assert.equal(
    enterDungeon(
      s,
      1,
      s.members.map((m) => m.id),
      "balanced",
      options,
      { goal, days },
    ),
    null,
  );
  return s;
}

test("seven global rarity budgets produce source-independent equipment and respect combat caps", () => {
  assert.deepEqual(equipmentRarities, [
    "Common",
    "Uncommon",
    "Rare",
    "Epic",
    "Legendary",
    "Mythic",
    "Ethereal",
  ]);
  for (const rarity of equipmentRarities) {
    const lower = makeRarityEquipment("sword", rarity, "low", 0);
    const upper = makeRarityEquipment("sword", rarity, "high", 0.999999);
    assert.equal(lower.combat!.stats!.attack, equipmentPower[rarity].min);
    assert.equal(upper.combat!.stats!.attack, equipmentPower[rarity].max);
    assert.ok(!equipmentSummary(upper).includes("NaN"));
  }
  const hero = veteran("Warrior");
  const equipment = ["sword", "armor", "shield", "pendant"].map((id, i) => ({
    ...makeRarityEquipment(id, "Ethereal", `e-${i}`, 0.999, hero.id),
    holderId: hero.id,
  }));
  assert.ok(memberBattleProfile(hero, equipment).stats.attack <= 80);
  assert.ok(
    !assessMission(
      [hero],
      {
        ...dungeonRequest(10, "boss"),
        encounter: { monsterId: "ember-dragon", count: 1 },
      },
      equipment,
      "determined",
    ).likelySuccess,
  );
});

test("ten floor identities expose threats without prescribing jobs and use world monster scales", () => {
  assert.equal(dungeonFloors.length, 10);
  assert.equal(dungeonFloors[6].name, "Fractured Sanctuary");
  for (const floor of dungeonFloors) {
    assert.ok(floor.residents?.length);
    assert.doesNotMatch(floor.description, /\b(Archer|Mage|Priest|Warrior)\b/);
    assert.ok(floor.boss.id.startsWith(`silverdeep-${floor.number}-`));
    for (const boss of [false, true]) {
      const weights = dungeonDropChances(floor.number, boss);
      assert.ok(
        Math.abs(Object.values(weights).reduce((a, b) => a + b) - 100) < 1e-8,
      );
      assert.ok(Object.values(weights).every((n) => n >= 0));
      if (boss) assert.equal(weights.Common, 0);
    }
  }
  assert.equal(dungeonFloors[0].inhabitants.stats.attack, 6);
  assert.ok(
    dungeonDropChances(10).Mythic > 0 && dungeonDropChances(10).Ethereal > 0,
  );
});

test("floor conditions and distances affect actual assessment without mutating members", () => {
  const party = [veteran("Mage"), veteran("Priest")],
    equipment = gear(party);
  const before = structuredClone(party);
  const monster = dungeonMonster(7, "inhabitants");
  const plain = assessMission(
    party,
    dungeonRequest(7, "inhabitants"),
    equipment,
    "balanced",
    monster,
    options,
  );
  const disrupted = assessMission(
    party,
    dungeonRequest(7, "inhabitants"),
    equipment,
    "balanced",
    monster,
    options,
    dungeonFloors[6].environment,
  );
  assert.ok(disrupted.combat!.power < plain.combat!.power);
  assert.deepEqual(party, before);
  const warrior = veteran("Warrior");
  assert.equal(
    assessMission(
      [warrior],
      dungeonRequest(2, "inhabitants"),
      [],
      "balanced",
      dungeonMonster(2, "inhabitants"),
    ).canComplete,
    false,
  );
});

test("prepared endgame parties can complete all ten planned boss expeditions without fixed job slots", () => {
  for (const jobs of [
    ["Warrior", "Archer", "Mage", "Priest"],
    ["Archer", "Archer", "Mage", "Priest"],
  ] as const) {
    const members = jobs.map((job, index) => veteran(job, `${job}-${index}`));
    const weapons = {
      Warrior: "sword",
      Archer: "bow",
      Mage: "staff",
      Priest: "prayer",
    };
    const equipment = members.flatMap((member) =>
      [weapons[member.job], "armor", "shield", "pendant"].map((id, index) => ({
        ...makeRarityEquipment(
          id,
          "Ethereal",
          `${member.id}-${index}`,
          0.99,
          member.id,
        ),
        holderId: member.id,
      })),
    );
    for (let floor = 1; floor <= 10; floor++) {
      const options = assignmentOptions(members, { tactics: "offensive" });
      const preview = previewDungeonPlan(members, equipment, floor, options, {
        goal: "boss",
        days: 6,
      });
      assert.ok(
        preview.some(
          (entry) => entry.stage === "boss" && entry.assessment.likelySuccess,
        ),
        `Floor ${floor}, ${jobs.join("/")}: ${preview.map((e) => e.assessment.reason).join("; ")}`,
      );
    }
  }
});

test("loot and training use completed exploration days, preserve floors, and award no guild EXP", () => {
  for (const goal of ["loot", "training"] as const) {
    let state = send(goal);
    const guildXp = state.eventSystem!.guildXp;
    const journey = dungeonJourney(state)!;
    for (let i = 0; i < journey.oneWayDays; i++) state = tick(state);
    assert.equal(
      state.dungeon!.runs[0].pendingLevelXp,
      0,
      "travel awards no EXP",
    );
    assert.equal(state.loot!.length, 0);
    state = finish(state);
    const run = state.dungeon!.runs[0];
    assert.equal(run.explorationDays, 5);
    assert.equal(run.outcome, "explored");
    assert.equal(run.pendingLevelXp, goal === "training" ? 105 : 70);
    assert.equal(highestDungeonFloor(state), 1);
    assert.equal(state.eventSystem!.guildXp, guildXp);
    assert.equal(state.members[0].levelXp, run.pendingLevelXp);
    const snapshot = structuredClone(state);
    assert.deepEqual(
      advanceDungeonDay(state, state.day),
      snapshot,
      "settlement cannot pay twice",
    );
  }
});

test("boss goal unlocks the next floor and returns early with a guaranteed good item", () => {
  let state = send("boss", 8);
  assert.equal(
    state.dungeon!.runs[0].returnDay,
    state.day + dungeonJourney(state)!.roundTripDays + 2,
    "departure estimate already accounts for early boss completion",
  );
  const guildXp = state.eventSystem!.guildXp;
  state = finish(state);
  const run = state.dungeon!.runs[0];
  assert.equal(run.outcome, "cleared");
  assert.equal(run.explorationDays, 2);
  assert.equal(highestDungeonFloor(state), 2);
  assert.equal(state.eventSystem!.guildXp, guildXp);
  assert.ok(state.loot!.length);
  const items = state.equipment.filter((i) => i.lootId === state.loot![0].id);
  assert.ok(items.some((i) => equipmentRarities.indexOf(i.rarity) >= 1));
  assert.equal(
    allocateLoot(state, state.loot![0].id, items[0].id, state.members[0].id),
    null,
  );
  assert.equal(items[0].ownerId, state.members[0].id);
});

test("retreat carries secured loot while total party loss discards unreturned rewards", () => {
  let state = send("loot", 5);
  while (!state.dungeon!.runs[0].encountersWon) state = tick(state);
  const run = state.dungeon!.runs[0];
  run.pendingDrops.push(makeRarityEquipment("bow", "Rare", "secured", 0.5));
  const earned = run.pendingLevelXp;
  for (const m of state.members) {
    m.health = 20;
    m.fatigue = 98;
    m.injury = "Critical injury";
  }
  state = finish(state);
  assert.equal(state.dungeon!.runs[0].outcome, "retreated");
  assert.ok(state.equipment.some((i) => i.id === "secured" && i.lootId));
  assert.equal(state.dungeon!.runs[0].pendingLevelXp, earned);
  let lost = send("loot", 5);
  lost.dungeon!.runs[0].pendingDrops.push(
    makeRarityEquipment("bow", "Rare", "lost", 0.5),
  );
  for (const m of lost.members) {
    m.status = "dead";
    m.health = 0;
  }
  lost = finish(lost);
  assert.equal(lost.dungeon!.runs[0].outcome, "fallen");
  assert.equal(lost.dungeon!.runs[0].pendingDrops.length, 0);
  assert.ok(!lost.equipment.some((i) => i.id === "lost"));
});

test("preview schedules the same encounters, fatigue and return as the server", () => {
  const state = start(),
    plan: DungeonPlan = { goal: "training", days: 5 };
  const carried = assignmentOptions(state.members, options);
  const preview = previewDungeonPlan(
    state.members,
    state.equipment,
    1,
    carried,
    plan,
  );
  const before = structuredClone(state.members);
  assert.equal(
    enterDungeon(
      state,
      1,
      state.members.map((m) => m.id),
      "balanced",
      carried,
      plan,
    ),
    null,
  );
  const finished = finish(state),
    run = finished.dungeon!.runs[0];
  assert.equal(
    run.encountersWon,
    preview.filter((e) => e.assessment.likelySuccess).length,
  );
  assert.equal(
    run.returnDay,
    state.day +
      dungeonJourney(state)!.roundTripDays +
      preview.reduce((s, e) => s + (e.days ?? 1), 0),
  );
  for (const member of before) {
    const expected = Math.max(
      1,
      member.health -
        preview.reduce(
          (sum, e) =>
            sum +
            (e.assessment.risks.find((r) => r.memberId === member.id)
              ?.healthLoss ?? 0),
          0,
        ),
    );
    assert.equal(
      finished.members.find((m) => m.id === member.id)!.health,
      expected,
    );
  }
});

test("drop rolls cover absent jobs and five successful loot days average seven to eight items", () => {
  const state = start();
  state.members = [state.members[0]];
  const run = { ...send("loot").dungeon!.runs[0], pendingDrops: [] };
  const jobs = new Set<string>(),
    types = new Set<string>();
  let found = 0;
  for (let seed = 1; seed <= 400; seed++) {
    run.id = `sample-${seed}`;
    const item = rollDungeonDrop(state, run, false, seed);
    if (item.job) jobs.add(item.job);
    types.add(item.type);
    // Count actual server drops across independent successful exploration rolls below.
    for (let day = 1; day <= 5; day++) {
      const rng = seededRandom(
        state.eventSystem!.seed ^ seedFromString(`${run.id}-${day}-search`),
      );
      for (let attempt = 0; attempt < dungeonLootAttempts("loot"); attempt++)
        if (rng() < dungeonLootChance("loot")) found++;
    }
  }
  assert.deepEqual([...jobs].sort(), ["Archer", "Mage", "Priest", "Warrior"]);
  assert.ok(types.has("Armor") && types.has("Shield"));
  assert.ok(found / 400 > 7 && found / 400 < 8);
  assert.equal(dungeonDailyXp(10), 32);
});

test("plans validate goals, duration, skill options and reject forged rewards", () => {
  for (const plan of [
    { goal: "loot", days: 0 },
    { goal: "boss", days: 1 },
    { goal: "training", days: 31 },
    { goal: "loot", days: 2.5 },
    { goal: "unknown", days: 5 },
    { goal: "loot", days: 5, xp: 999 },
  ]) {
    assert.equal(validDungeonPlan(plan), false);
    assert.equal(
      parseGuildMutation({
        revision: 0,
        command: ["enterDungeon", 1, ["Archer"], "balanced", options, plan],
      }),
      null,
    );
  }
  assert.ok(
    parseGuildMutation({
      revision: 0,
      command: [
        "enterDungeon",
        1,
        ["Archer"],
        "balanced",
        options,
        { goal: "loot", days: 5 },
      ],
    }),
  );
});

test("planned runs, independent drops, rarity and exact member EXP persist across database reload", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const state = start();
    await createGuildSave(db, "planned-dungeon", state);
    let result = await updateGuildSave(db, "planned-dungeon", 0, [
      "enterDungeon",
      1,
      state.members.map((m) => m.id),
      "balanced",
      options,
      { goal: "loot", days: 5 },
    ]);
    assert.ok(result?.ok, result?.notice?.text);
    const original = result.state.dungeon!.runs[0];
    assert.equal(original.balanceVersion, 3);
    assert.equal(original.plannedDays, 5);
    const saved = await getGuildSave(db, "planned-dungeon");
    assert.deepEqual(saved.state.dungeon!.runs[0], original);
    let revision = 1;
    for (
      let i = 0;
      i < 15 && result!.state.dungeon!.runs[0].phase !== "completed";
      i++
    ) {
      result = await updateGuildSave(db, "planned-dungeon", revision++, [
        "nextDay",
      ]);
      assert.ok(result?.ok, result?.notice?.text);
      const read = await getGuildSave(db, "planned-dungeon");
      assert.deepEqual(read.state.dungeon, result.state.dungeon);
    }
    assert.equal(result!.state.dungeon!.runs[0].outcome, "explored");
    assert.equal(result!.state.dungeon!.runs[0].pendingLevelXp, 70);
    assert.equal(
      result!.state.eventSystem!.guildXp,
      state.eventSystem!.guildXp,
    );
    assert.equal(
      new Set(result!.state.equipment.map((i) => i.id)).size,
      result!.state.equipment.length,
    );
  } finally {
    await db.close();
  }
});

test("multi-day defensive exploration previews the same resident sequence, timing and injuries as the server", () => {
  let chosen: GuildState | undefined;
  let steps: ReturnType<typeof previewDungeonPlan> = [];
  const plan: DungeonPlan = { goal: "loot", days: 6 };
  const draft = {
    tactics: "defensive" as const,
    activeSkills: { Warrior: ["heavy-strike"], Mage: ["arcane-bolt"] },
  };
  for (let power = 5; power <= 18; power++) {
    const state = start();
    state.members = [veteran("Warrior"), veteran("Mage")].map((m) => ({
      ...m,
      level: 5,
      attributes: Object.fromEntries(
        Object.keys(m.attributes).map((key) => [key, power]),
      ) as typeof m.attributes,
    }));
    state.equipment = [];
    for (let floor = 1; floor < 4; floor++)
      state.dungeon!.clearedFloors[String(floor)] = 0;
    const preview = previewDungeonPlan(state.members, [], 4, draft, plan);
    if (
      preview.length >= 2 &&
      preview[0].days === 2 &&
      preview
        .slice(0, 2)
        .every(
          (e) =>
            e.assessment.likelySuccess && e.assessment.deathRisk === "none",
        )
    ) {
      chosen = state;
      steps = preview;
      break;
    }
  }
  assert.ok(chosen, "Expected a viable two-day defensive encounter fixture");
  let state = chosen;
  const departed = state.day,
    journey = dungeonJourney(state)!;
  assert.equal(
    enterDungeon(
      state,
      4,
      state.members.map((m) => m.id),
      "balanced",
      draft,
      plan,
    ),
    null,
  );
  const expectedHealth = new Map(state.members.map((m) => [m.id, 100]));
  let fatigue = journey.oneWayDays * 3;
  for (const entry of steps.slice(0, 2)) {
    const due = departed + journey.oneWayDays + entry.day!;
    assert.equal(state.dungeon!.runs[0].nextActionDay, due);
    while (state.day < due) state = tick(state);
    fatigue += dungeonExplorationFatigue(4) * entry.days!;
    for (const risk of entry.assessment.risks)
      expectedHealth.set(
        risk.memberId,
        Math.max(
          risk.critical ? 10 : 1,
          expectedHealth.get(risk.memberId)! - risk.healthLoss,
        ),
      );
    for (const member of state.members) {
      assert.equal(member.health, expectedHealth.get(member.id));
      assert.equal(member.fatigue, Math.min(100, fatigue));
    }
  }
});

test("migration 13 upgrades old equipment labels and adds plan fields without resetting an in-flight expedition", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const state = start();
    assert.equal(
      enterDungeon(
        state,
        1,
        state.members.map((m) => m.id),
        "balanced",
        options,
      ),
      null,
    );
    state.dungeon!.runs[0].pendingDrops.push(
      makeRarityEquipment("bow", "Uncommon", "old-drop", 0.5),
    );
    await createGuildSave(db, "dungeon-upgrade", state);
    await db.query("UPDATE guild_equipment SET rarity='Superior' WHERE id=$1", [
      state.equipment[0].id,
    ]);
    await db.query("UPDATE guild_dungeon_drops SET rarity='Superior'");
    for (const column of [
      "goal",
      "plannedDays",
      "explorationDays",
      "pendingLevelXp",
      "pendingRankXp",
    ])
      await db.query(`ALTER TABLE guild_dungeon_runs DROP COLUMN "${column}"`);
    const migration = migrations.find((m) => m.version === 13)!;
    await db.transaction(async (sql) => {
      for (const statement of migration.sql
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean))
        await sql.query(statement);
    });
    const restored = (await getGuildSave(db, "dungeon-upgrade")).state;
    assert.equal(restored.gold, state.gold);
    assert.deepEqual(restored.members, state.members);
    assert.equal(
      restored.dungeon!.runs[0].returnDay,
      state.dungeon!.runs[0].returnDay,
    );
    assert.equal(restored.dungeon!.runs[0].balanceVersion, 1);
    assert.equal(restored.dungeon!.runs[0].pendingDrops[0].rarity, "Uncommon");
    assert.deepEqual(restored.equipment[0].combat, state.equipment[0].combat);
    assert.equal(restored.equipment[0].ownerId, state.equipment[0].ownerId);
    assert.equal(restored.equipment[0].rarity, "Uncommon");
  } finally {
    await db.close();
  }
});
