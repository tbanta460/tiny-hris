import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { memberBattleProfile, assessMission } from "../src/Data/mission";
import {
  skillById,
  skillDescription,
  skillSlots,
} from "../src/Data/memberSkills";
import {
  attackPower,
  choosePresetSkills,
  missionLoadoutError,
} from "../src/Data/tactics";
import { missionTiming } from "../src/Data/missionTiming";
import { monsterById, encounterSkillProfile } from "../src/Data/monsters";
import {
  monsterSkillCategory,
  monsterSkillDescription,
} from "../src/Data/monsterSkillEffects";
import { createDatabase, getDatabase, type Database } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { handleGuildApi } from "../src/server/api";
import { NextRequest } from "next/server";
import type { Adventurer, GuildRequest } from "../src/Types/guild";
import type { MissionOptions } from "../src/Types/mission";

function mage(): Adventurer {
  const base = createGuildStart(7).members.find((m) => m.job === "Mage")!;
  return {
    ...base,
    skills: [
      "arcane-bolt",
      "arcane-burst",
      "arcane-piercing",
      "spell-interrupt",
    ],
    equippedSkills: { active: ["arcane-bolt"], passive: [] },
  };
}
const job = (): GuildRequest => ({
  ...createGuildStart(7).requests.at(-1)!,
  workDays: 2,
});

test("Arcane Bolt is magic attack power, not a Magic stat bonus", () => {
  const member = mage(),
    profile = memberBattleProfile(member),
    foe = {
      ...monsterById("granary-rat")!,
      stats: {
        hp: 40,
        attack: 5,
        defense: 0,
        magic: 0,
        resistance: 0,
        speed: 1,
      },
    };
  assert.equal(
    profile.stats.magic,
    memberBattleProfile({
      ...member,
      equippedSkills: { active: [], passive: [] },
    }).stats.magic,
  );
  assert.equal(
    attackPower(
      { ...profile.stats, magic: 20 },
      skillById("arcane-bolt"),
      foe,
      1,
      { physical: true, magical: true },
    ),
    30,
  );
  assert.match(
    skillDescription(skillById("arcane-bolt")!),
    /6 \+ 120% of Magic/,
  );
  assert.match(
    skillDescription(skillById("shield-wall")!),
    /Grants \+4 Defense/,
  );
});
test("two carried attacks are alternatives; only one attack and one support contribute", () => {
  const member = mage(),
    request = { ...job(), encounter: { monsterId: "granary-rat", count: 1 } };
  const single = assessMission([member], request, [], "balanced", undefined, {
    tactics: "balanced",
    activeSkills: { [member.id]: ["arcane-bolt"] },
  });
  const both = assessMission([member], request, [], "balanced", undefined, {
    tactics: "balanced",
    activeSkills: { [member.id]: ["arcane-bolt", "arcane-burst"] },
  });
  assert.equal(single.combat!.power, both.combat!.power);
  assert.equal(both.skillUses![0].attackId, "arcane-bolt");
  assert.equal(both.skillUses![0].supportId, undefined);
  assert.ok(
    missionLoadoutError([member], {
      tactics: "balanced",
      activeSkills: {
        [member.id]: ["arcane-bolt", "arcane-burst", "arcane-piercing"],
      },
    }),
  );
  assert.equal(skillSlots.active, 2);
  const support = assessMission([member], request, [], "balanced", undefined, {
    tactics: "defensive",
    activeSkills: { [member.id]: ["arcane-bolt", "spell-interrupt"] },
  });
  assert.ok(support.combat!.power < single.combat!.power);
  assert.equal(
    support.skillUses![0].attackShare + support.skillUses![0].supportShare,
    1,
  );
});
test("monster profiles use a main attack, one special and eligible passives", () => {
  const dragon = monsterById("ember-dragon")!,
    result = encounterSkillProfile(dragon, 1, [mage()]);
  const selected = dragon.skills.filter((s) => result.skillIds.includes(s.id));
  assert.equal(
    selected.filter((s) => monsterSkillCategory(s) === "Attack").length,
    1,
  );
  assert.equal(
    selected.filter((s) => monsterSkillCategory(s) === "Special").length,
    1,
  );
  assert.equal(
    selected.filter((s) => monsterSkillCategory(s) === "Passive").length,
    1,
  );
  assert.equal(result.attackType, "magic");
  for (const skill of selected)
    assert.doesNotMatch(monsterSkillDescription(skill), /round/i);
  const wolf = monsterById("thorn-wolf")!;
  assert.ok(
    encounterSkillProfile(wolf, 1, [mage(), mage()]).stats.attack <
      encounterSkillProfile(wolf, 3, [mage(), mage()]).stats.attack,
  );
});
test("presets choose learned skills without overriding ownership or exceeding two slots", () => {
  const member = mage();
  for (const tactics of ["offensive", "balanced", "defensive"] as const) {
    const ids = choosePresetSkills(member, tactics);
    assert.ok(ids.length <= 2);
    assert.ok(ids.every((id) => member.skills.includes(id)));
    assert.deepEqual(ids, choosePresetSkills(member, tactics));
  }
  assert.ok(
    choosePresetSkills(member, "defensive").includes("spell-interrupt"),
  );
  assert.ok(
    missionLoadoutError([member], {
      tactics: "balanced",
      activeSkills: { [member.id]: ["cleanse"] },
    }),
  );
  assert.ok(
    missionLoadoutError([member], {
      tactics: "balanced",
      activeSkills: { other: ["arcane-bolt"] },
    }),
  );
});
test("defensive timing changes work only; strong teams and non-combat work avoid arbitrary delays", () => {
  const member = mage(),
    request = {
      ...job(),
      locationId: "alderfall",
      encounter: { monsterId: "ruin-golem", count: 1 },
    };
  const balanced = missionTiming([member], request, [], "balanced", {
    tactics: "balanced",
  });
  const defensive = missionTiming([member], request, [], "balanced", {
    tactics: "defensive",
  });
  assert.equal(defensive.oneWayDays, balanced.oneWayDays);
  assert.ok(defensive.workDays > balanced.workDays);
  assert.equal(
    defensive.durationDays - balanced.durationDays,
    defensive.workDays - balanced.workDays,
  );
  const peaceful = { ...request, encounter: undefined };
  assert.equal(
    missionTiming([member], peaceful, [], "balanced", { tactics: "defensive" })
      .workDays,
    2,
  );
  const veteran = {
    ...member,
    attributes: {
      strength: 100,
      agility: 100,
      vitality: 100,
      intelligence: 100,
      willpower: 100,
      perception: 100,
    },
  };
  assert.equal(
    missionTiming(
      [veteran],
      { ...request, encounter: { monsterId: "granary-rat", count: 1 } },
      [],
      "balanced",
      { tactics: "defensive" },
    ).workDays,
    2,
  );
});
test("dispatch stores exact preview timing and carried skills without changing default loadout", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const state = normalizeWorld(createGuildStart(7), 7);
    state.gold = 10000;
    state.eventSystem!.schedulingEnabled = false;
    const member = mage();
    state.members = [member];
    state.world.discovered.alderfall = 1;
    const request = {
      ...job(),
      locationId: "alderfall",
      encounter: { monsterId: "ruin-golem", count: 1 },
    };
    state.requests = [request];
    await createGuildSave(db, "tactics-save", state);
    const options: MissionOptions = {
      tactics: "defensive",
      activeSkills: { [member.id]: ["arcane-piercing", "spell-interrupt"] },
    };
    const timing = missionTiming(
      [member],
      request,
      state.equipment,
      "balanced",
      options,
      Object.keys(state.world.discovered),
    );
    const sent = await updateGuildSave(db, "tactics-save", 0, [
      "dispatch",
      request.id,
      [member.id],
      "balanced",
      options,
    ]);
    assert.ok(sent?.ok, sent?.notice?.text);
    const expedition = sent.state.expeditions.at(-1)!;
    assert.equal(expedition.returnDay, state.day + timing.durationDays);
    assert.equal(
      expedition.objectiveDay,
      state.day + timing.oneWayDays + timing.workDays,
    );
    assert.deepEqual(
      expedition.mission!.skillUses![0].active,
      options.activeSkills![member.id],
    );
    assert.deepEqual(
      sent.state.members[0].equippedSkills,
      member.equippedSkills,
    );
    const reread = await getGuildSave(db, "tactics-save");
    assert.deepEqual(
      reread.state.expeditions.at(-1)!.mission,
      expedition.mission,
    );
    const tomorrow = await updateGuildSave(db, "tactics-save", 1, ["nextDay"]);
    assert.ok(tomorrow?.ok);
    assert.equal(tomorrow.state.members[0].health, 100);
    assert.equal(
      tomorrow.state.expeditions.at(-1)!.missionResolvedDay,
      undefined,
    );
    let progressed = tomorrow,
      revision = 2;
    while (progressed.state.day < expedition.returnDay) {
      const next = await updateGuildSave(db, "tactics-save", revision++, [
        "nextDay",
      ]);
      assert.ok(next?.ok);
      progressed = next;
    }
    const finished = progressed.state.expeditions.find(
      (e) => e.id === expedition.id,
    )!;
    assert.equal(finished.status, "completed");
    assert.equal(finished.missionResolvedDay, expedition.objectiveDay);
  } finally {
    await db.close();
  }
});
test("dungeon stores selected skills and the same two-phase schedule shown by preview", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const state = normalizeWorld(createGuildStart(7), 7);
    state.gold = 10000;
    state.eventSystem!.schedulingEnabled = false;
    state.world.discovered.silverdeep = 1;
    const member = {
      ...mage(),
      attributes: {
        strength: 100,
        agility: 100,
        vitality: 100,
        intelligence: 100,
        willpower: 100,
        perception: 100,
      },
    };
    state.members = [member];
    await createGuildSave(db, "dungeon-tactics", state);
    const options: MissionOptions = {
      tactics: "defensive",
      activeSkills: { [member.id]: ["arcane-bolt", "spell-interrupt"] },
    };
    const { previewDungeon, dungeonJourney } =
      await import("../src/Data/dungeon");
    const preview = previewDungeon(
        [member],
        state.equipment,
        1,
        "balanced",
        options,
      ),
      journey = dungeonJourney(state)!;
    const sent = await updateGuildSave(db, "dungeon-tactics", 0, [
      "enterDungeon",
      1,
      [member.id],
      "balanced",
      options,
    ]);
    assert.ok(sent?.ok, sent?.notice?.text);
    const run = sent.state.dungeon!.runs.at(-1)!;
    assert.equal(
      run.nextActionDay,
      state.day + journey.oneWayDays + preview[0].assessment.workDays!,
    );
    assert.equal(
      run.returnDay,
      state.day +
        journey.roundTripDays +
        preview[0].assessment.workDays! +
        preview[1].assessment.workDays!,
    );
    assert.deepEqual(
      (await getGuildSave(db, "dungeon-tactics")).state.dungeon!.runs.at(-1)!
        .options,
      options,
    );
  } finally {
    await db.close();
  }
});

test("Request Board scoped API dependencies all succeed after migration", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const register = await handleGuildApi(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "board_tactics",
          password: "temporary123",
        }),
      }),
      ["auth", "register"],
      db,
    );
    assert.equal(register.status, 201);
    const cookie = register.headers.get("set-cookie")!.split(";")[0];
    for (const route of [
      "guild/summary",
      "requests",
      "members",
      "world",
      "equipment",
      "institutions",
      "expeditions",
    ]) {
      const response = await handleGuildApi(
        new NextRequest("http://localhost/api/" + route, {
          headers: { cookie },
        }),
        route.split("/"),
        db,
      );
      assert.equal(response.status, 200, route);
    }
  } finally {
    await db.close();
  }
});
test("database cache reopens an older schema exactly once during a code update", async () => {
  const cache = globalThis as typeof globalThis & {
    guildDatabase?: Promise<Database>;
    guildDatabaseVersion?: number;
  };
  const oldPromise = cache.guildDatabase,
    oldVersion = cache.guildDatabaseVersion,
    oldUrl = process.env.DATABASE_URL,
    oldDir = process.env.PGLITE_DATA_DIR;
  let closed = 0;
  cache.guildDatabase = Promise.resolve({
    close: async () => {
      closed++;
    },
  } as Database);
  cache.guildDatabaseVersion = 6;
  process.env.DATABASE_URL = "";
  process.env.PGLITE_DATA_DIR = "memory://";
  process.env.ALLOW_LOCAL_DATABASE = "true";
  try {
    const a = getDatabase(),
      b = getDatabase();
    assert.equal(a, b);
    const db = await a;
    assert.equal(closed, 1);
    assert.equal(cache.guildDatabaseVersion, 11);
    assert.equal(
      (await db.query("SELECT 1 FROM guild_skill_studies")).length,
      0,
    );
    await db.close();
  } finally {
    cache.guildDatabase = oldPromise;
    cache.guildDatabaseVersion = oldVersion;
    if (oldUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = oldUrl;
    if (oldDir === undefined) delete process.env.PGLITE_DATA_DIR;
    else process.env.PGLITE_DATA_DIR = oldDir;
  }
});
