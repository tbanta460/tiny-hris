import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { monsters, encounterSkillProfile } from "../src/Data/monsters";
import {
  memberSkills,
  skillDescription,
  skillLoadout,
  skillSlots,
  rollStartingSkills,
  techniqueStats,
  learnedSkills,
} from "../src/Data/memberSkills";
import {
  skillStudyPreview,
  canEquipSkillLoadout,
  finishSkillStudy,
} from "../src/Data/skillTraining";
import {
  assessMission,
  memberBattleProfile,
  memberHealing,
  missionSkillRequirement,
} from "../src/Data/mission";
import { monsterSkillDescription } from "../src/Data/monsterSkillEffects";
import { equipMemberSkills } from "../src/server/guild/skills";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import { guildResource } from "../src/server/guild/resources";
import { parseGuildMutation } from "../src/server/guild/commands";
import { commandEndpoint } from "../src/Types/apiRoutes";
import {
  triggerEpidemic,
  resolveEpidemicObjective,
} from "../src/server/guild/epidemic";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import type {
  Adventurer,
  AdventurerJob,
  GuildRequest,
} from "../src/Types/guild";

const member = (job: AdventurerJob, ids: string[]): Adventurer => ({
  ...createGuildStart(7).members.find((m) => m.job === job)!,
  skills: ids,
  equippedSkills: {
    active: ids.filter(
      (id) => memberSkills.find((s) => s.id === id)?.kind === "active",
    ),
    passive: ids.filter(
      (id) => memberSkills.find((s) => s.id === id)?.kind === "passive",
    ),
  },
});
const request = (monsterId: string): GuildRequest => ({
  ...createGuildStart(7).requests.at(-1)!,
  encounter: { monsterId, count: 1 },
});

test("fixed skill tiers, names and counters all have concrete shared effects", () => {
  assert.equal(
    new Set(memberSkills.map((s) => s.id)).size,
    memberSkills.length,
  );
  for (const skill of memberSkills) {
    assert.ok([1, 2, 3].includes(skill.tier));
    assert.ok(skillDescription(skill).length > 0);
    assert.doesNotMatch(skillDescription(skill), /undefined|NaN/);
    assert.ok(Object.keys(skill.effects).length);
  }
  for (const monster of monsters)
    for (const skill of monster.skills)
      assert.equal(skill.description, monsterSkillDescription(skill));
  assert.equal(skillSlots.active, 2);
  assert.equal(skillSlots.passive, 2);
});
test("starting skills are visible, deterministic, job-specific and varied without rerolling", () => {
  const base = member("Warrior", []),
    combinations = new Set<string>();
  for (let seed = 0; seed < 40; seed++) {
    const rolled = rollStartingSkills(base, seed);
    assert.deepEqual(rolled, rollStartingSkills(base, seed));
    assert.equal(rolled.skills.length, 2);
    assert.ok(learnedSkills(rolled).every((s) => s.job === "Warrior"));
    assert.equal(skillLoadout(rolled).active.length, 1);
    assert.equal(skillLoadout(rolled).passive.length, 1);
    combinations.add(rolled.skills.join("/"));
  }
  assert.ok(combinations.size >= 4);
});
test("loadouts reject unlearned, duplicate, cross-job and excessive skills; unequipped effects vanish", () => {
  const warrior = member("Warrior", [
    "heavy-strike",
    "armor-break",
    "shield-wall",
    "sword-guard",
    "iron-resolve",
  ]);
  assert.equal(
    canEquipSkillLoadout(warrior, {
      active: ["armor-break"],
      passive: ["iron-resolve"],
    }),
    true,
  );
  for (const load of [
    { active: ["cleanse"], passive: [] },
    { active: ["armor-break", "armor-break"], passive: [] },
    {
      active: ["heavy-strike", "armor-break", "shield-wall", "sword-guard"],
      passive: [],
    },
  ])
    assert.equal(canEquipSkillLoadout(warrior, load), false);
  const original = structuredClone(warrior);
  warrior.equippedSkills = { active: [], passive: [] };
  assert.deepEqual(techniqueStats(warrior), {});
  warrior.equippedSkills = { active: ["heavy-strike"], passive: [] };
  assert.equal(techniqueStats(warrior).attack, undefined);
  assert.ok(
    memberBattleProfile(warrior).stats.attack ===
      memberBattleProfile({
        ...warrior,
        equippedSkills: { active: [], passive: [] },
      }).stats.attack,
  );
  assert.deepEqual(original.skills, warrior.skills);
  const state = normalizeWorld(createGuildStart(7), 7);
  state.members = [{ ...warrior, status: "expedition" }];
  assert.match(
    equipMemberSkills(state, warrior.id, { active: [], passive: [] })!,
    /returns/,
  );
});
test("monster poison and pressure require equipped counters, never job presence", () => {
  const basilisk = monsters.find((m) => m.id === "basilisk")!,
    priest = member("Priest", ["cleanse", "sanctuary"]);
  const bare = { ...priest, equippedSkills: { active: [], passive: [] } };
  assert.equal(encounterSkillProfile(basilisk, 1, [bare]).poisonPercent, 3);
  assert.ok(
    Math.abs(encounterSkillProfile(basilisk, 1, [priest]).poisonPercent - 1.2) <
      1e-9,
  );
  assert.equal(
    encounterSkillProfile(basilisk, 1, [bare]).partyModifiers.speed,
    -35,
  );
  assert.equal(
    encounterSkillProfile(basilisk, 1, [priest]).partyModifiers.speed,
    -17.5,
  );
  const wolf = monsters.find((m) => m.id === "thorn-wolf")!,
    scout = member("Archer", ["forest-tracking"]);
  assert.ok(
    encounterSkillProfile(wolf, 1, [
      { ...scout, equippedSkills: { active: [], passive: [] } },
    ]).pressure > 0,
  );
  assert.equal(encounterSkillProfile(wolf, 1, [scout]).pressure, 0);
});
test("purification and care tiers are hard capabilities; stats never replace carried skills", () => {
  const mage = member("Mage", ["grand-purification"]),
    base = {
      ...request("granary-rat"),
      encounter: undefined,
      epidemicAction: "purify" as const,
    };
  const bare = { ...mage, equippedSkills: { active: [], passive: [] } };
  assert.equal(
    missionSkillRequirement([bare], { ...base, eventPriority: "low" }),
    null,
  );
  assert.match(
    missionSkillRequirement([bare], { ...base, eventPriority: "high" })!,
    /Grand Purification/,
  );
  assert.equal(
    assessMission([bare], { ...base, eventPriority: "high" }).canComplete,
    false,
  );
  assert.equal(
    missionSkillRequirement([mage], { ...base, eventPriority: "high" }),
    null,
  );
  const priest = member("Priest", ["healing-light", "restoration"]),
    care = {
      ...base,
      epidemicAction: "care" as const,
      eventPriority: "high" as const,
    };
  assert.match(
    missionSkillRequirement(
      [
        {
          ...priest,
          equippedSkills: { active: ["healing-light"], passive: [] },
        },
      ],
      care,
    )!,
    /Restoration/,
  );
  assert.equal(missionSkillRequirement([priest], care), null);
  assert.ok(
    memberHealing(priest, 10, 1) >
      memberHealing(
        {
          ...priest,
          equippedSkills: { active: ["healing-light"], passive: [] },
        },
        10,
        1,
      ),
  );
});
test("armor penetration, wards, poison resistance and healing affect actual encounter outcomes", () => {
  const warrior = member("Warrior", ["armor-break"]);
  warrior.attributes = {
    strength: 12,
    agility: 8,
    vitality: 10,
    intelligence: 1,
    willpower: 4,
    perception: 4,
  };
  const foe = {
    ...monsters.find((m) => m.id === "living-armor")!,
    stats: {
      hp: 150,
      attack: 18,
      defense: 20,
      magic: 0,
      resistance: 15,
      speed: 4,
    },
    skills: [],
  };
  const fight = request(foe.id);
  const withSkill = assessMission([warrior], fight, [], "determined", foe),
    without = assessMission(
      [{ ...warrior, equippedSkills: { active: [], passive: [] } }],
      fight,
      [],
      "determined",
      foe,
    );
  assert.ok(
    withSkill.risks[0].healthLoss < without.risks[0].healthLoss ||
      (withSkill.likelySuccess && !without.likelySuccess),
  );
  assert.deepEqual(
    assessMission([warrior], fight, [], "determined", foe),
    withSkill,
  );
  const archer = member("Archer", ["venom-resistance"]);
  const poison = {
    ...foe,
    stats: { ...foe.stats, hp: 10000, attack: 0, defense: 0 },
    skills: monsters.find((m) => m.id === "dunestinger-scorpion")!.skills,
  };
  assert.ok(
    assessMission([archer], fight, [], "balanced", poison).risks[0].healthLoss <
      assessMission(
        [{ ...archer, equippedSkills: { active: [], passive: [] } }],
        fight,
        [],
        "balanced",
        poison,
      ).risks[0].healthLoss,
  );
});
test("elemental wards and stronger healing reduce simulated damage, not just tooltip values", () => {
  const mage = member("Mage", ["flame-ward"]),
    priest = member("Priest", ["restoration"]);
  const fire = {
    ...monsters.find((m) => m.id === "ember-dragon")!,
    combat: { movement: "ground" as const, distance: 0 },
    stats: {
      hp: 10000,
      attack: 15,
      magic: 10,
      defense: 5,
      resistance: 5,
      speed: 8,
    },
    skills: [],
  };
  const fight = request(fire.id);
  assert.ok(
    assessMission([mage], fight, [], "balanced", fire).risks[0].healthLoss <
      assessMission(
        [{ ...mage, equippedSkills: { active: [], passive: [] } }],
        fight,
        [],
        "balanced",
        fire,
      ).risks[0].healthLoss,
  );
  const strong = assessMission([mage, priest], fight, [], "balanced", fire),
    weak = assessMission(
      [mage, { ...priest, equippedSkills: { active: [], passive: [] } }],
      fight,
      [],
      "balanced",
      fire,
    );
  assert.ok(
    strong.risks.reduce((n, r) => n + r.healthLoss, 0) <
      weak.risks.reduce((n, r) => n + r.healthLoss, 0),
  );
});

test("academy preview excludes learned skills and preserves the chosen loadout", () => {
  const state = createGuildStart(7),
    mage = member("Mage", ["arcane-bolt"]),
    academy = state.institutions.find((i) => i.type === "academy")!;
  const preview = skillStudyPreview(mage, academy, "offense", 1)!;
  assert.ok(!preview.pool.includes("arcane-bolt"));
  assert.deepEqual(preview, skillStudyPreview(mage, academy, "offense", 1));
  const a = finishSkillStudy(mage, preview),
    b = finishSkillStudy(mage, preview);
  assert.deepEqual(a, b);
  assert.equal(a.member.skills.length, 2);
  assert.deepEqual(a.member.equippedSkills, mage.equippedSkills);
  assert.ok(preview.pool.includes(a.skill!.id));
});
test("skills and academy learning survive SQL saves, scoped reads, reload and revision checks", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const state = normalizeWorld(createGuildStart(7), 7);
    state.gold = 10000;
    state.eventSystem!.schedulingEnabled = false;
    const saved = await createGuildSave(db, "skill-save", state);
    const mage = saved.state.members.find((m) => m.job === "Mage")!,
      academy = state.institutions.find((i) => i.type === "academy")!;
    const load = { active: [], passive: [] };
    let result = await updateGuildSave(db, "skill-save", 0, [
      "equipSkills",
      mage.id,
      load,
    ]);
    assert.ok(result?.ok);
    const reread = await getGuildSave(db, "skill-save");
    assert.deepEqual(
      reread.state.members.find((m) => m.id === mage.id)!.equippedSkills,
      load,
    );
    result = await updateGuildSave(db, "skill-save", 1, [
      "studySkill",
      mage.id,
      academy.id,
      "support",
    ]);
    assert.ok(result?.ok, result?.notice?.text);
    const studying = result.state.members.find((m) => m.id === mage.id)!,
      study = studying.skillStudy!;
    assert.ok(study);
    const [guild] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE legacy_token_hash='skill-save'",
    );
    const detail = await guildResource(
      db,
      guild.id,
      "members",
      new URLSearchParams({ id: mage.id }),
    );
    assert.deepEqual(detail.data.members![0].skillStudy, study);
    assert.equal(
      (
        await updateGuildSave(db, "skill-save", 1, [
          "equipSkills",
          mage.id,
          load,
        ])
      )?.ok,
      false,
    );
    assert.equal(
      (
        await updateGuildSave(db, "skill-save", 2, [
          "equipSkills",
          mage.id,
          load,
        ])
      )?.ok,
      false,
    );
    let revision = 2;
    while (result.state.day < study.endDay) {
      result = await updateGuildSave(db, "skill-save", revision++, ["nextDay"]);
      assert.ok(result?.ok);
    }
    const learned = result.state.members.find((m) => m.id === mage.id)!;
    assert.equal(learned.skills.length, mage.skills.length + 1);
    assert.equal(learned.skillStudy, undefined);
    assert.deepEqual(learned.equippedSkills, load);
    assert.equal(
      (
        await db.query("SELECT * FROM guild_skill_studies WHERE guild_id=$1", [
          guild.id,
        ])
      ).length,
      0,
    );
    const persisted = await getGuildSave(db, "skill-save");
    assert.deepEqual(
      persisted.state.members.find((m) => m.id === mage.id)!.skills,
      learned.skills,
    );
    assert.ok(
      persisted.state.reports.some((r) =>
        r.body.includes("Select it in the member's skill loadout"),
      ),
    );
  } finally {
    await db.close();
  }
});
test("escalation during travel cannot be purified with a stale low-tier request", () => {
  const state = normalizeWorld(createGuildStart(7), 7);
  assert.equal(triggerEpidemic(state, "aurelia", "low", true), null);
  const outbreak = state.epidemics!.outbreaks[0];
  outbreak.identified = true;
  const mage = { ...member("Mage", []), status: "expedition" as const };
  state.members = [mage];
  const job = {
    ...request("granary-rat"),
    id: "stale-purification",
    epidemicId: outbreak.id,
    epidemicAction: "purify" as const,
    eventPriority: "low" as const,
  };
  state.expeditions = [
    {
      id: "purifier",
      requestId: job.id,
      memberIds: [mage.id],
      departedDay: 1,
      returnDay: 4,
      readiness: 80,
      status: "active",
    },
  ];
  outbreak.tier = "high";
  assert.match(resolveEpidemicObjective(state, job, 2)!, /Grand Purification/);
  assert.ok(outbreak.contamination > 0);
  mage.skills = ["grand-purification"];
  mage.equippedSkills = { active: ["grand-purification"], passive: [] };
  assert.equal(resolveEpidemicObjective(state, job, 2), null);
  assert.equal(outbreak.contamination, 0);
});

test("migration 7 upgrades a schema-6 database without altering existing progress", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "guild-skill-upgrade-"));
  const location = path.join(directory, "postgres");
  try {
    const first = await createDatabase(undefined, location);
    let expected;
    try {
      const saved = await createGuildSave(first, "skill-upgrade");
      expected = {
        day: saved.state.day,
        gold: saved.state.gold,
        skills: saved.state.members.map((m) => m.skills),
      };
      await first.query("DROP TABLE guild_skill_studies");
      for (const table of ["guild_members", "guild_candidate_profiles"])
        for (const column of [
          "skillSystemVersion",
          "equippedSkills_active",
          "equippedSkills_passive",
        ])
          await first.query(`ALTER TABLE ${table} DROP COLUMN "${column}"`);
      await first.query('DELETE FROM "SchemaMigrations" WHERE version=7');
    } finally {
      await first.close();
    }
    const upgraded = await createDatabase(undefined, location);
    try {
      const saved = await getGuildSave(upgraded, "skill-upgrade");
      assert.deepEqual(
        {
          day: saved.state.day,
          gold: saved.state.gold,
          skills: saved.state.members.map((m) => m.skills),
        },
        expected,
      );
      const fks = await upgraded.query(
        "SELECT conname FROM pg_constraint WHERE conrelid='guild_skill_studies'::regclass AND contype='f'",
      );
      assert.equal(fks.length, 3);
      assert.equal(
        (
          await upgraded.query(
            'SELECT 1 FROM "SchemaMigrations" WHERE version=7',
          )
        ).length,
        1,
      );
    } finally {
      await upgraded.close();
    }
  } finally {
    assert.equal(path.dirname(directory), tmpdir());
    assert.ok(path.basename(directory).startsWith("guild-skill-upgrade-"));
    await rm(directory, { recursive: true, force: true });
  }
});

test("skill commands validate types and have dedicated member endpoints", () => {
  assert.ok(
    parseGuildMutation({
      revision: 0,
      command: ["equipSkills", "mage", { active: [], passive: [] }],
    }),
  );
  assert.equal(
    parseGuildMutation({
      revision: 0,
      command: ["equipSkills", "mage", { active: ["x", "x"], passive: [] }],
    }),
    null,
  );
  assert.equal(
    parseGuildMutation({
      revision: 0,
      command: ["studySkill", "mage", "solmere", "whatever"],
    }),
    null,
  );
  assert.equal(
    commandEndpoint(["studySkill", "mage", "solmere", "support"]),
    "members/mage/skill-study",
  );
});
