import test from "node:test";
import assert from "node:assert/strict";
import { createGuildStart } from "../src/server/guild/seed";
import { addLevelExperience } from "../src/Data/memberProgression";
import { trainingPreview } from "../src/Data/education";
import { memberBattleProfile, assessMission } from "../src/Data/mission";
import { evaluateCombat } from "../src/Data/missionCombat";
import {
  MEMBER_STAT_CAPS,
  MEMBER_LEVEL_CAP,
  attributeKeys,
} from "../src/Data/memberBalance";
import { memberSkills } from "../src/Data/memberSkills";
import { monsterById, monsters } from "../src/Data/monsters";
import { classifyMonster } from "../src/Data/monsterClassification";
import { dungeonFloors, previewDungeon } from "../src/Data/dungeon";
import { veteran, gear } from "./fixtures/endgame";
import type { AdventurerJob, GuildEquipment } from "../src/Types/guild";
const jobs: AdventurerJob[] = ["Warrior", "Archer", "Mage", "Priest"];
const state = createGuildStart(7);
const request = {
  ...state.requests[0],
  partySize: 1,
  workDays: 1,
  encounter: { monsterId: "ember-dragon", count: 1 },
};
const subsets = (ids: string[]) => [
  [],
  ...ids.map((id) => [id]),
  ...ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b])),
];

test("level XP stops at 30, rank stays independent, and education cannot overshoot or charge capped attributes", () => {
  const m = veteran("Warrior");
  const below = addLevelExperience({ ...m, level: 29, levelXp: 519 }, 1);
  assert.equal(below.level, 30);
  assert.equal(below.levelXp, 0);
  const max = addLevelExperience(m, 1_000_000);
  assert.equal(max.level, MEMBER_LEVEL_CAP);
  assert.equal(max.levelXp, 0);
  assert.equal(max.rank, m.rank);
  assert.deepEqual(max.attributes, m.attributes);
  const academy = state.institutions.find((i) => i.type === "academy")!;
  assert.equal(
    trainingPreview(
      m,
      { program: "short", attributes: ["strength"] },
      academy,
      1,
    ),
    null,
  );
  const close = { ...m, attributes: { ...m.attributes, strength: 19 } };
  assert.equal(
    trainingPreview(
      close,
      { program: "intensive", attributes: ["strength"] },
      academy,
      1,
    )!.gains.strength,
    1,
  );
  assert.equal(
    trainingPreview(
      close,
      { program: "combined", attributes: ["strength", "agility"] },
      academy,
      1,
    ),
    null,
  );
});

test("base, equipment and legacy profiles share bounded stats and fatigue reduces capped power", () => {
  for (const job of jobs) {
    const m = veteran(job),
      base = memberBattleProfile(m),
      items = gear([m]);
    const boosts: GuildEquipment[] = [
      {
        id: "boost",
        name: "Ceiling test",
        type: "Accessory",
        slot: "accessory",
        rarity: "Rare",
        condition: 100,
        bonus: "",
        ownerId: m.id,
        holderId: m.id,
        combat: {
          stats: {
            hp: 100000,
            attack: 100000,
            defense: 100000,
            magic: 100000,
            resistance: 100000,
            speed: 100000,
          },
          attributes: Object.fromEntries(attributeKeys.map((k) => [k, 100000])),
        },
      },
    ];
    const inflated = memberBattleProfile(m, [...items, ...boosts]);
    assert.deepEqual(inflated.stats, MEMBER_STAT_CAPS);
    assert.ok(Object.values(inflated.attributes).every((n) => n <= 25));
    const legacy = {
      ...m,
      statScale: undefined,
      level: 999,
      attributes: Object.fromEntries(
        attributeKeys.map((k) => [k, 100]),
      ) as typeof m.attributes,
    };
    const copy = structuredClone(legacy);
    const result = memberBattleProfile(legacy, boosts);
    for (const k of Object.keys(
      MEMBER_STAT_CAPS,
    ) as (keyof typeof MEMBER_STAT_CAPS)[])
      assert.ok(result.stats[k] <= MEMBER_STAT_CAPS[k]);
    assert.deepEqual(legacy, copy);
    assert.ok(
      memberBattleProfile({ ...m, fatigue: 80 }, [...items, ...boosts]).stats
        .attack < inflated.stats.attack,
    );
    assert.deepEqual(memberBattleProfile({ ...m, rank: 5 }), base);
  }
});

test("no solo build can defeat Dragon across every current legal skill pair, both stat scales, all priorities and tactics", () => {
  const dragon = monsterById("ember-dragon")!;
  let cases = 0;
  for (const job of jobs) {
    const all = memberSkills.filter((s) => s.job === job);
    for (const active of subsets(
      all.filter((s) => s.kind === "active").map((s) => s.id),
    ))
      for (const passive of subsets(
        all.filter((s) => s.kind === "passive").map((s) => s.id),
      ))
        for (const legacy of [false, true]) {
          const m = {
            ...veteran(job),
            equippedSkills: { active, passive },
            ...(legacy
              ? {
                  statScale: undefined,
                  level: 999,
                  attributes: Object.fromEntries(
                    attributeKeys.map((k) => [k, 100]),
                  ) as (typeof state.members)[0]["attributes"],
                }
              : {}),
          };
          for (const stance of ["safe", "balanced", "determined"] as const)
            for (const tactics of [
              "offensive",
              "balanced",
              "defensive",
            ] as const) {
              // Stronger than any obtainable item set: grant every stat ceiling and full reach.
              const result = evaluateCombat(
                [
                  {
                    member: m,
                    stats: { ...MEMBER_STAT_CAPS },
                    capabilities: {
                      physicalRange: 40,
                      magicRange: 40,
                      groundingRange: 40,
                      healing: job === "Priest" ? 1 : 0,
                    },
                  },
                ],
                request,
                dragon,
                stance,
                { tactics },
              );
              assert.equal(
                result.likelySuccess,
                false,
                JSON.stringify({
                  job,
                  active,
                  passive,
                  stance,
                  tactics,
                  legacy,
                }),
              );
              cases++;
            }
        }
  }
  assert.ok(cases > 10_000);
  // Upper bound includes an attack with the largest current base and scale,
  // ignores enemy armor/debuffs, and uses the strongest actual Dragon-family bonus.
  const attackSkills = memberSkills.filter((s) => s.effects.attack);
  const maximumRaw = Math.max(
    ...attackSkills.map(
      (s) => s.effects.attack!.base + 80 * s.effects.attack!.scale,
    ),
  );
  const dragonBonus = Math.max(
    0,
    ...memberSkills.map((s) => s.effects.familyDamage?.Dragon ?? 0),
  );
  assert.ok(
    maximumRaw * (1 + dragonBonus / 100) * 1.1 * 10 * 1.3 < dragon.stats.hp,
  );
});

test("different endgame compositions beat Dragon without mandatory job slots; low-level and unreachable teams fail", () => {
  for (const composition of [
    ["Archer", "Archer", "Archer", "Priest"],
    ["Archer", "Archer", "Archer", "Archer"],
    ["Mage", "Mage", "Archer", "Priest"],
    ["Mage", "Mage", "Mage", "Priest"],
  ] as AdventurerJob[][]) {
    const team = composition.map((job, i) => veteran(job, `${job}-${i}`));
    const r = assessMission(
      team,
      request,
      gear(team),
      "determined",
      undefined,
      { tactics: "offensive" },
    );
    assert.equal(r.likelySuccess, true, composition.join("+"));
    assert.ok(r.risks.every((r) => r.deathChance === 0));
  }
  const melee = Array.from({ length: 4 }, (_, i) =>
    veteran("Warrior", `w-${i}`),
  );
  assert.equal(
    assessMission(melee, request, gear(melee), "determined").canComplete,
    false,
  );
  assert.equal(
    assessMission(
      state.members.slice(0, 4),
      request,
      state.equipment,
      "determined",
    ).likelySuccess,
    false,
  );
});

test("catalog tiers remain consistent, Dragon remains above Silverdeep guardians, and a trained party can clear every floor", () => {
  const team = jobs.map((j, i) => veteran(j, `${j}-${i}`));
  for (const monster of monsters)
    assert.equal(classifyMonster(monster), monster.tier, monster.id);
  for (const floor of dungeonFloors) {
    assert.ok(floor.boss.stats.hp < monsterById("ember-dragon")!.stats.hp);
    const preview = previewDungeon(team, gear(team), floor.number, "balanced", {
      tactics: "offensive",
    });
    assert.equal(preview.length, 2);
    assert.ok(
      preview.every((e) => e.assessment.likelySuccess),
      `floor ${floor.number}`,
    );
  }
});
