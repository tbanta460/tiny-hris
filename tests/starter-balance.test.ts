import assert from "node:assert/strict";
import test from "node:test";
import {
  createGuildStart,
  createGuildPrototype,
} from "../src/server/guild/seed";
import {
  createStarterRoster,
  starterPackage,
} from "../src/server/guild/starterRoster";
import { memberBattleProfile } from "../src/Data/mission";
import { adventurerBattleStats } from "../src/Data/monsters";
import { equipmentEffects, equipmentOwner } from "../src/Data/equipment";
import { trainingPreview } from "../src/Data/education";
import { examReadiness } from "../src/Data/memberProgression";
import { formatMoney } from "../src/Data/currency";
import {
  jobAttributes,
  STARTING_GUILD_SILVER,
} from "../src/Data/memberBalance";
import { generateGraduates } from "../src/Data/academyGraduation";
import { teamReadiness } from "../src/Data/guildPrototype";
import { createDatabase } from "../src/server/db";
import { authenticate, hashToken } from "../src/server/auth";
import { getGuildSave, updateGuildSave } from "../src/server/guild/save";
import { seedFromString } from "../src/Data/monsterAttack";

test("starter packages have explicit 80/18/2 boundaries, varied identities and one improved member at most", () => {
  assert.equal(starterPackage(0), "ordinary");
  assert.equal(starterPackage(0.799999), "ordinary");
  assert.equal(starterPackage(0.8), "promising");
  assert.equal(starterPackage(0.979999), "promising");
  assert.equal(starterPackage(0.98), "excellent");
  const counts = { ordinary: 0, promising: 0, excellent: 0 };
  for (let seed = 0; seed < 5_000; seed++) {
    const roster = createStarterRoster(seed);
    counts[roster.quality]++;
    assert.equal(roster.members.length, 6);
    assert.equal(new Set(roster.members.map((member) => member.name)).size, 6);
    assert.equal(new Set(roster.members.map((member) => member.job)).size, 4);
    assert.equal(
      roster.members.filter((member) => member.startingQuality !== "ordinary")
        .length,
      roster.quality === "ordinary" ? 0 : 1,
    );
    for (const member of roster.members) {
      assert.equal(member.level, 1);
      assert.equal(member.rank, 1);
      assert.equal(member.gold, 30);
      assert.equal(member.health, 100);
      assert.equal(member.fatigue, 0);
      assert.equal(member.rankXp, 0);
      assert.equal(member.levelXp, 0);
      assert.ok(
        Object.values(member.attributes).every(
          (value) => value >= 1 && value <= 4,
        ),
      );
      const primary = jobAttributes[member.job][0];
      assert.equal(
        member.attributes[primary],
        { ordinary: 2, promising: 3, excellent: 4 }[member.startingQuality!],
      );
    }
  }
  assert.ok(counts.ordinary > 3_850 && counts.ordinary < 4_150);
  assert.ok(counts.promising > 750 && counts.promising < 1_050);
  assert.ok(counts.excellent > 65 && counts.excellent < 135);
  assert.deepEqual(createStarterRoster(16), createStarterRoster(16));
  assert.notDeepEqual(createStarterRoster(16), createStarterRoster(17));
});

test("100-HP base, level and attributes share the small scale while rank and health do not inflate maximum HP", () => {
  for (const job of ["Warrior", "Archer", "Mage", "Priest"] as const) {
    const member = {
      ...createGuildStart().members[0],
      job,
      skills: [],
      mood: 100,
      attributes: {
        strength: 1,
        agility: 1,
        vitality: 1,
        intelligence: 1,
        willpower: 1,
        perception: 1,
      },
    };
    const base = memberBattleProfile(member);
    assert.equal(base.stats.hp, job === "Warrior" ? 110 : 100);
    assert.deepEqual(memberBattleProfile({ ...member, rank: 5 }), base);
    assert.equal(
      memberBattleProfile({ ...member, health: 70 }).stats.hp,
      base.stats.hp,
    );
    assert.equal(
      adventurerBattleStats({
        ...member,
        attributes: { ...member.attributes, vitality: 2 },
      }).hp,
      base.stats.hp + 5,
    );
    const leveled = adventurerBattleStats({ ...member, level: 6 });
    for (const key of Object.keys(leveled) as (keyof typeof leveled)[])
      assert.ok(leveled[key] > base.stats[key]);
  }
  const legacy = createGuildPrototype().members[0];
  assert.equal(
    adventurerBattleStats(legacy).hp,
    60 + legacy.attributes.vitality * 2 + legacy.level * 4,
  );
});

test("starter gear is personally owned and adds exactly one combat point without attribute bonuses", () => {
  const state = createGuildStart(95);
  assert.equal(state.gold, 900);
  assert.equal(state.equipment.length, 6);
  for (const member of state.members) {
    const [item] = state.equipment.filter(
      (item) => equipmentOwner(item) === member.id,
    );
    assert.ok(item.templateId!.startsWith("starter-"));
    assert.equal(item.holderId, member.id);
    assert.equal(item.rarity, "Common");
    assert.equal(equipmentEffects(item).attributes, undefined);
    const without = memberBattleProfile(member);
    const withGear = memberBattleProfile(member, state.equipment);
    assert.deepEqual(withGear.attributes, member.attributes);
    const key =
      member.job === "Warrior" || member.job === "Archer" ? "attack" : "magic";
    assert.equal(withGear.stats[key], without.stats[key] + 1);
  }
  assert.ok(
    state.applicants.every(
      (applicant) =>
        applicant.member.level === 1 &&
        Object.values(applicant.member.attributes).every((value) => value <= 2),
    ),
  );
});

test("small-scale training, certification and task percentages match small attributes", () => {
  const state = createGuildStart();
  const member = state.members[0];
  const academy = state.institutions[0];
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
  const combined = trainingPreview(
    member,
    { program: "combined", attributes: ["strength", "agility"] },
    academy,
    1,
  )!;
  assert.equal(short.gains.strength, 1);
  assert.equal(intensive.gains.strength, 2);
  assert.deepEqual(combined.gains, { strength: 1, agility: 1 });
  assert.ok(intensive.endDay > short.endDay);
  assert.ok(combined.endDay > intensive.endDay);
  const ready = {
    ...member,
    rankXp: 100,
    xp: 100,
    trainingRankXp: 30,
    attributes: {
      strength: 4,
      agility: 4,
      vitality: 4,
      intelligence: 4,
      willpower: 4,
      perception: 4,
    },
  };
  assert.equal(examReadiness(ready).required, 4);
  assert.equal(examReadiness(ready).eligible, true);
  const request = { ...state.requests[1], kind: "gathering" as const };
  const weak = {
    ...member,
    skills: [],
    attributes: {
      ...member.attributes,
      perception: 1,
      intelligence: 1,
      agility: 1,
    },
  };
  const trained = {
    ...weak,
    attributes: { ...weak.attributes, perception: 4 },
  };
  assert.ok(teamReadiness([trained], request) > teamReadiness([weak], request));
  assert.ok(teamReadiness([trained], request) < 98);
  for (const graduate of generateGraduates(academy, 1, 88, true)) {
    assert.equal(graduate.member.statScale, 2);
    assert.ok(
      Object.values(graduate.member.attributes).every((value) => value <= 4),
    );
  }
});

test("currency uses integer silver and converts denominations including signed reports", () => {
  assert.equal(formatMoney(0), "0 silver");
  assert.equal(formatMoney(30), "30 silver");
  assert.equal(formatMoney(999), "999 silver");
  assert.equal(formatMoney(1000), "1 gold");
  assert.equal(formatMoney(1250), "1 gold 250 silver");
  assert.equal(formatMoney(-1250), "−1 gold 250 silver");
  assert.equal(formatMoney(12000), "12 gold");
  assert.equal(formatMoney(Number.NaN), "0 silver");
});

test("account creation persists its roll, login cannot reroll and reset restores the original roster after progression", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const auth = await authenticate(db, "register", {
      username: "starter_one",
      password: "password123",
    });
    const other = await authenticate(db, "register", {
      username: "starter_two",
      password: "password123",
    });
    const [a] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE owner_id=$1",
      [auth.account.id],
    );
    const [b] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE owner_id=$1",
      [other.account.id],
    );
    const original = (await getGuildSave(db, a.id)).state;
    assert.equal(original.starterSeed, seedFromString(auth.account.id));
    assert.notDeepEqual(
      original.members,
      (await getGuildSave(db, b.id)).state.members,
    );
    await authenticate(db, "login", {
      username: "starter_one",
      password: "password123",
    });
    assert.deepEqual(
      (await getGuildSave(db, a.id)).state.members,
      original.members,
    );
    const next = await updateGuildSave(db, a.id, 0, ["nextDay"]);
    assert.ok(next?.ok);
    assert.equal(next.state.gold, STARTING_GUILD_SILVER - 108);
    const reset = await updateGuildSave(db, a.id, 1, ["reset"]);
    assert.ok(reset?.ok);
    assert.deepEqual(reset.state.members, original.members);
    assert.deepEqual(reset.state.equipment, original.equipment);
    assert.equal(reset.state.starterPackage, original.starterPackage);
    assert.equal(reset.state.gold, 900);
    assert.deepEqual(
      (await getGuildSave(db, a.id)).state.members,
      original.members,
    );
    assert.equal((await getGuildSave(db, b.id)).state.day, 1);
    // Session hashes are independent from the persistent account roll seed.
    assert.notEqual(hashToken(auth.token), String(original.starterSeed));
  } finally {
    await db.close();
  }
});
