import assert from "node:assert/strict";
import test from "node:test";
import {
  monsters,
  monsterById,
  encounterSkillProfile,
  encounterAdvantage,
} from "../src/Data/monsters";
import { worldLocations } from "../src/Data/world";
import { createGuildPrototype } from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import type { Adventurer } from "../src/Types/guild";

const member = (job: Adventurer["job"]): Adventurer => ({
  ...structuredClone(createGuildPrototype().members[0]),
  job,
  skills:
    job === "Priest"
      ? ["cleanse"]
      : job === "Archer"
        ? ["forest-tracking"]
        : [],
  rank: 1,
  level: 1,
  attributes: {
    strength: 45,
    agility: 45,
    vitality: 45,
    intelligence: 45,
    willpower: 45,
    perception: 45,
  },
});

test("dummy catalog preserves world/save references and valid threat capacities", () => {
  const ids = new Set(monsters.map((monster) => monster.id));
  assert.equal(ids.size, 22);
  const placeIds = new Set(worldLocations.map((place) => place.id));
  for (const place of worldLocations) {
    for (const id of place.habitat ?? [])
      assert.ok(ids.has(id), `${place.id}: ${id}`);
  }
  for (const request of normalizeWorld(createGuildPrototype()).requests) {
    if (request.encounter) assert.ok(ids.has(request.encounter.monsterId));
  }
  for (const monster of monsters) {
    assert.equal(monster.prototype, true);
    assert.ok(monster.skills.length && monster.traits.length);
    assert.ok(monster.habitats.every((id) => placeIds.has(id)));
    assert.ok(monster.stats.hp > 0);
    assert.ok(
      Object.values(monster.stats).every(
        (value) => Number.isFinite(value) && value >= 0,
      ),
    );
    assert.equal(
      new Set(monster.skills.map((skill) => skill.id)).size,
      monster.skills.length,
    );
    for (const effect of monster.worldEffects) {
      assert.ok(effect.conditions.length && effect.affectedNeeds.length);
      if ("percent" in effect.impact)
        assert.ok(effect.impact.percent > 0 && effect.impact.percent <= 100);
    }
    if (monster.remains === "crystal")
      assert.equal(monster.aftermath.hazard, undefined);
  }
});

test("pack advantage activates only when outnumbering; repeated previews never grow catalog stats", () => {
  const wolf = monsterById("thorn-wolf")!;
  const original = structuredClone(wolf);
  const party = [member("Warrior"), member("Archer")];
  assert.equal(encounterSkillProfile(wolf, 2, party).stats.attack, 12);
  assert.equal(encounterSkillProfile(wolf, 3, party).stats.attack, 14);
  assert.equal(encounterSkillProfile(wolf, 3, party).stats.attack, 14);
  assert.deepEqual(wolf, original);
});

test("equipped poison support and scouting counter threats without duplicate-skill stacking", () => {
  const moth = monsterById("spore-moth")!;
  const unsupported = encounterSkillProfile(moth, 3, [member("Warrior")]);
  assert.equal(unsupported.poisonPercent, 2);
  const priest = encounterSkillProfile(moth, 3, [member("Priest")]);
  assert.equal(priest.poisonPercent, 0.8);
  assert.ok(priest.notes.some((note) => note.countered));
  assert.equal(
    encounterSkillProfile(moth, 3, [member("Priest"), member("Priest")])
      .poisonPercent,
    0.8,
  );
  const goblin = monsterById("goblin-scout")!;
  assert.equal(
    encounterSkillProfile(goblin, 2, [member("Priest")]).pressure,
    1,
  );
  assert.equal(
    encounterSkillProfile(goblin, 2, [member("Archer")]).pressure,
    0,
  );
});

test("member combat attributes and threat count change the existing expedition calculation", () => {
  const request = {
    ...normalizeWorld(createGuildPrototype()).requests[0],
    encounter: { monsterId: "spore-moth", count: 1 },
  };
  const weak = member("Warrior");
  weak.attributes = {
    strength: 1,
    agility: 1,
    vitality: 1,
    intelligence: 1,
    willpower: 1,
    perception: 1,
  };
  const resilient = structuredClone(weak);
  resilient.attributes.willpower = 95;
  assert.ok(
    encounterAdvantage([resilient], request) >
      encounterAdvantage([weak], request),
  );
  assert.ok(
    encounterAdvantage([weak], {
      ...request,
      encounter: { monsterId: "spore-moth", count: 4 },
    }) < encounterAdvantage([weak], request),
  );
  assert.equal(encounterAdvantage([], request), 0);
  assert.equal(
    encounterAdvantage([weak], { ...request, encounter: undefined }),
    0,
  );
  assert.equal(
    encounterAdvantage([weak], {
      ...request,
      encounter: { monsterId: "unknown", count: 1 },
    }),
    0,
  );
});
