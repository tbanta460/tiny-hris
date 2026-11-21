import test from "node:test";
import assert from "node:assert/strict";
import {
  monsters,
  monsterById,
  encounterSkillProfile,
} from "../src/Data/monsters";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { handleWorldDay } from "../src/server/guild/world";
import { assessMission } from "../src/Data/mission";
import { worldLocations } from "../src/Data/world";
import { classifyMonster } from "../src/Data/monsterClassification";
import { dungeonFloors } from "../src/Data/dungeon";
import {
  englishPayload,
  englishText,
} from "../src/server/localization/english";
import { createDatabase } from "../src/server/db";
import { readMonsters } from "../src/server/catalogApi";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { migrateEnglishText } from "../src/server/db/englishUpgrade";
import {
  registerBattleRemains,
  advanceEpidemicWorld,
} from "../src/server/guild/epidemic";
import type { GuildRequest } from "../src/Types/guild";

test("starter rat request stays open through registration and settles through real dispatch", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const start = await createGuildSave(db, "rat-dispatch");
    assert.equal(
      start.state.requests.find((request) => request.id === "granary-rats")!
        .status,
      "open",
    );
    const sent = await updateGuildSave(db, "rat-dispatch", 0, [
      "dispatch",
      "granary-rats",
      ["rowan"],
      "safe",
    ]);
    assert.ok(sent?.ok, sent?.notice?.text);
    const returned = await updateGuildSave(db, "rat-dispatch", 1, ["nextDay"]);
    assert.ok(returned?.ok);
    assert.equal(
      returned.state.requests.find((request) => request.id === "granary-rats")!
        .status,
      "completed",
    );
    assert.equal(returned.state.gold, 847);
    assert.equal(
      returned.state.members.find((member) => member.id === "rowan")!.gold,
      57,
    );
  } finally {
    await db.close();
  }
});

test("catalog has 22 classified species, stable legacy IDs, distinct roles and valid habitats", () => {
  const expected: Record<string, number> = {
    "granary-rat": 1,
    skeleton: 1,
    "duskfang-bat": 1,
    harpy: 2,
    mimic: 2,
    wyvern: 4,
    basilisk: 3,
    "ruin-golem": 3,
    "grave-ghoul": 2,
    "spore-moth": 2,
    orc: 2,
    "living-armor": 3,
    "dunestinger-scorpion": 2,
    "miregulp-toad": 2,
    "white-dune-whale": 4,
    "briarthorn-rabbit": 1,
    "death-knight": 4,
    "ember-dragon": 5,
  };
  const locations = new Set(worldLocations.map((place) => place.id));
  assert.equal(monsters.length, 22);
  for (const monster of monsters)
    assert.equal(classifyMonster(monster), monster.tier, monster.id);
  for (const floor of dungeonFloors) {
    assert.equal(classifyMonster(floor.boss), floor.boss.tier);
    assert.equal(classifyMonster(floor.inhabitants), floor.inhabitants.tier);
  }
  for (const [id, tier] of Object.entries(expected)) {
    const monster = monsterById(id)!;
    assert.ok(monster, id);
    assert.equal(monster.tier, tier);
    assert.ok(monster.family);
    assert.ok(monster.habitats.every((id) => locations.has(id)));
    assert.ok(monster.skills.length);
    assert.ok(
      Object.values(monster.stats).every(
        (value) => Number.isFinite(value) && value >= 0,
      ),
    );
  }
  assert.equal(monsterById("spore-moth")!.name, "Mireveil Moth");
  assert.ok(
    !monsters.some((monster) =>
      /spore ant|^bat$|wayvern|sekeleton/i.test(monster.name),
    ),
  );
  assert.equal(monsterById("white-dune-whale")!.combat.movement, "ground");
  assert.equal(
    monsterById("white-dune-whale")!.temperament.disposition,
    "Passive",
  );
  assert.equal(monsterById("living-armor")!.remains, "crystal");
  assert.equal(monsterById("spore-moth")!.remains, "corpse");
});

test("novice rat request is completable and melee cannot reach a flying target", () => {
  const state = normalizeWorld(createGuildStart(0), 77);
  const warrior = state.members.find((member) => member.job === "Warrior")!;
  const rats = state.requests.find((request) => request.id === "granary-rats")!;
  assert.equal(rats.status, "open");
  const result = assessMission([warrior], rats, state.equipment, "safe");
  assert.equal(result.likelySuccess, true);
  assert.equal(result.deathRisk, "none");
  const request = {
    ...rats,
    encounter: { monsterId: "duskfang-bat", count: 1 },
  };
  assert.equal(
    assessMission([warrior], request, state.equipment).canComplete,
    false,
  );
  const archer = state.members.find((member) => member.job === "Archer")!;
  assert.equal(
    assessMission([archer], request, state.equipment).canComplete,
    true,
  );
  const level = monsterById("granary-rat")!.tier;
  encounterSkillProfile(monsterById("granary-rat")!, 100, state.members);
  assert.equal(monsterById("granary-rat")!.tier, level);
  assert.ok(
    !state.eventSystem!.schedule.some(
      (entry) =>
        (entry as unknown as { monsterId: string }).monsterId ===
        "ember-dragon",
    ),
  );
});

test("Basilisk gaze modifies encounter speed, support halves it and repeated assessment never stacks effects", () => {
  const state = createGuildStart(0);
  const archer = {
    ...state.members[0],
    attributes: { ...state.members[0].attributes, agility: 12 },
  };
  const priest = {
    ...state.members.find((m) => m.job === "Priest")!,
    skills: ["Sanctuary"],
    equippedSkills: { active: ["sanctuary"], passive: [] },
  };
  const basilisk = monsterById("basilisk")!;
  const original = structuredClone(basilisk);
  assert.equal(
    encounterSkillProfile(basilisk, 1, [archer]).partyModifiers.speed,
    -35,
  );
  assert.equal(
    encounterSkillProfile(basilisk, 1, [archer, priest]).partyModifiers.speed,
    -17.5,
  );
  const foe = {
    ...basilisk,
    stats: {
      hp: 100,
      attack: 15,
      defense: 0,
      magic: 0,
      resistance: 0,
      speed: 10,
    },
    skills: basilisk.skills.filter((skill) => skill.id === "basilisk-gaze"),
  };
  const request: GuildRequest = {
    ...state.requests[0],
    encounter: { monsterId: basilisk.id, count: 1 },
  };
  const baseline = assessMission(
    [archer],
    request,
    state.equipment,
    "balanced",
    { ...foe, skills: [] },
  );
  const slowed = assessMission(
    [archer],
    request,
    state.equipment,
    "balanced",
    foe,
  );
  assert.ok(slowed.risks[0].healthLoss > baseline.risks[0].healthLoss);
  assert.deepEqual(
    assessMission([archer], request, state.equipment, "balanced", foe),
    slowed,
  );
  assert.deepEqual(basilisk, original);
});

test("Mireveil corpses create cleanup work, crystals retain their physical outcome", () => {
  let state = normalizeWorld(createGuildStart(), 77);
  state.eventSystem!.schedulingEnabled = false;
  const battle = {
    id: "moth-water",
    locationId: "alderfall",
    siteId: "well",
    encounter: { monsterId: "spore-moth", count: 2 },
  };
  registerBattleRemains(state, battle, state.day);
  assert.equal(state.world.remains[0].remainsType, "corpse");
  assert.equal(state.world.remains[0].waterRiskDay, 4);
  assert.ok(
    state.requests.some(
      (request) => request.remainsId === state.world.remains[0].id,
    ),
  );
  for (let day = 2; day <= 4; day++)
    state = advanceEpidemicWorld({ ...state, day }, new Set());
  assert.ok(
    state.epidemics!.outbreaks.some((outbreak) => outbreak.status === "active"),
  );
  const legacy = normalizeWorld(createGuildStart(), 77);
  legacy.world.remains.push({
    id: "legacy-moth",
    monsterId: "spore-moth",
    count: 1,
    locationId: "mistwood",
    day: 1,
    remainsType: "crystal",
  });
  const later = handleWorldDay(legacy, 10, new Set(), legacy.requests);
  assert.ok(
    !later.world.incidents.some(
      (incident) => incident.source === "legacy-moth",
    ),
  );
});

test("legacy English conversion is idempotent and preserves player names, IDs, numbers and deferred story text", () => {
  const data = {
    guildName: "Pangan & Air",
    username: "anggota",
    id: "peta-wilayah",
    day: 18,
    gold: 2732,
    activity: "Siap menerima penugasan",
    rarity: "Umum",
    report: {
      title: "Catatan harian · Hari 2",
      body: "Kebutuhan 6 anggota: 108 silver. Pemasukan penugasan: 0 silver. Semua kebutuhan dasar anggota terpenuhi.",
    },
    story: {
      storyId: "main",
      title: "Surat di Balai Guild",
      body: "Utusan kerajaan datang.",
    },
  };
  const english = englishPayload(data);
  assert.equal(english.guildName, data.guildName);
  assert.equal(english.username, data.username);
  assert.equal(english.id, data.id);
  assert.equal(english.day, data.day);
  assert.equal(english.gold, data.gold);
  assert.equal(english.activity, "Ready for assignment");
  assert.equal(english.rarity, "Common");
  assert.match(english.report.body, /Assignment income/);
  assert.doesNotMatch(english.report.body, /anggota|Kebutuhan|penugasan/);
  assert.deepEqual(english.story, data.story);
  assert.deepEqual(englishPayload(english), english);
  assert.equal(englishText("toString"), "toString");
  assert.equal(englishText("constructor"), "constructor");
});

test("SQL catalog matches battle definitions and text migration preserves progress and ownership", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const catalog = await readMonsters(db);
    assert.equal(catalog.length, 22);
    for (const row of catalog) {
      const source = monsterById(row.id)!;
      assert.equal(row.tier, source.tier);
      assert.equal(row.family, source.family);
      assert.equal(row.temperament.disposition, source.temperament.disposition);
      assert.deepEqual(row.stats, source.stats);
      assert.equal(row.skills.length, source.skills.length);
    }
    await assert.rejects(
      db.query("UPDATE catalog_monsters SET tier=6 WHERE id='granary-rat'"),
    );
    await createGuildSave(db, "english-upgrade");
    const [guild] = await db.query<{
      id: string;
      day: number;
      gold: number;
      revision: number;
    }>(
      "SELECT id,day,gold,revision FROM guilds WHERE legacy_token_hash='english-upgrade'",
    );
    await db.query(
      "UPDATE guild_members SET activity='Siap menerima penugasan' WHERE guild_id=$1",
      [guild.id],
    );
    await db.query(
      "UPDATE guild_equipment SET rarity='Umum',type='Senjata' WHERE guild_id=$1",
      [guild.id],
    );
    await db.query(
      "UPDATE guild_requests SET title='Antarkan surat ke Alderfall' WHERE guild_id=$1 AND id='visit-alderfall'",
      [guild.id],
    );
    const ownership = await db.query(
      'SELECT id,"ownerId","holderId" FROM guild_equipment ORDER BY id',
    );
    await db.transaction((sql) => migrateEnglishText(sql));
    assert.deepEqual(
      (
        await db.query("SELECT id,day,gold,revision FROM guilds WHERE id=$1", [
          guild.id,
        ])
      )[0],
      guild,
    );
    assert.deepEqual(
      await db.query(
        'SELECT id,"ownerId","holderId" FROM guild_equipment ORDER BY id',
      ),
      ownership,
    );
    assert.equal(
      (
        await db.query<{ activity: string }>(
          "SELECT activity FROM guild_members WHERE guild_id=$1 LIMIT 1",
          [guild.id],
        )
      )[0].activity,
      "Ready for assignment",
    );
    assert.equal(
      (
        await db.query<{ rarity: string }>(
          "SELECT rarity FROM guild_equipment WHERE guild_id=$1 LIMIT 1",
          [guild.id],
        )
      )[0].rarity,
      "Common",
    );
    assert.equal(
      (
        await db.query<{ title: string }>(
          "SELECT title FROM guild_requests WHERE guild_id=$1 AND id='visit-alderfall'",
          [guild.id],
        )
      )[0].title,
      "Deliver a letter to Alderfall",
    );
    const before = (await getGuildSave(db, "english-upgrade")).state.members;
    const action = await updateGuildSave(db, "english-upgrade", 0, [
      "rest",
      "elara",
    ]);
    assert.ok(action?.ok);
    assert.equal(
      action.state.members[0].activity,
      "Scheduled rest at the guild",
    );
    assert.equal(action.state.members[0].level, before[0].level);
  } finally {
    await db.close();
  }
});
