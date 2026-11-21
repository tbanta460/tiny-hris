import type { Adventurer, BattleStats, GuildRequest } from "@/Types/guild";
import { equippedSkills } from "./memberSkills";
import {
  monsterSkillCategory,
  effectCounterTag,
  counterSkillExamples,
} from "./monsterSkillEffects";
import type { MonsterDefinition } from "@/Types/monster";
import {
  starterBattleStats,
  usesStarterScale,
  MEMBER_LEVEL_CAP,
  effectiveAttributeCap,
  limitBattleStats,
} from "./memberBalance";

export type { MonsterDefinition } from "@/Types/monster";
import { monsters } from "./monsterCatalog";
export {
  monsters,
  monsterTierLabels,
  monsterTierDescriptions,
} from "./monsterCatalog";
export const monsterById = (id: string) =>
  monsters.find((monster) => monster.id === id);
export const battleLabels: Record<keyof BattleStats, string> = {
  hp: "HP",
  attack: "Attack",
  defense: "Defense",
  magic: "Magic",
  resistance: "Resistance",
  speed: "Speed",
};
export function adventurerBattleStats(member: Adventurer): BattleStats {
  member = {
    ...member,
    level: Math.min(MEMBER_LEVEL_CAP, member.level),
    attributes: Object.fromEntries(
      Object.entries(member.attributes).map(([key, value]) => [
        key,
        Math.min(effectiveAttributeCap(member), value),
      ]),
    ) as Adventurer["attributes"],
  };
  if (usesStarterScale(member))
    return limitBattleStats(starterBattleStats(member));
  const { strength, agility, vitality, intelligence, willpower, perception } =
    member.attributes;
  return limitBattleStats({
    hp: Math.round(60 + vitality * 2 + member.level * 4),
    attack: Math.round(
      (member.job === "Archer" ? agility * 0.7 + perception * 0.3 : strength) +
        member.level * 0.4,
    ),
    defense: Math.round(
      vitality * 0.6 +
        strength * 0.25 +
        (member.job === "Warrior" ? 18 : 0) +
        member.level * 0.2,
    ),
    magic: Math.round(
      (intelligence * 0.7 + willpower * 0.3) *
        (member.job === "Mage" || member.job === "Priest" ? 1.2 : 0.5) +
        member.level * 0.35,
    ),
    resistance: Math.round(
      willpower * 0.65 + intelligence * 0.25 + member.level * 0.2,
    ),
    speed: Math.round(agility * 0.8 + perception * 0.2 + member.level * 0.1),
  });
}

export function encounterSkillProfile(
  monster: MonsterDefinition,
  count: number,
  members: Adventurer[],
  supportShares?: ReadonlyMap<string, number>,
) {
  const stats = { ...monster.stats };
  const bonuses: Partial<Record<keyof BattleStats, number>> = {};
  const partyModifiers: Partial<Record<"attack" | "magic" | "speed", number>> =
    {};
  let pressure = 0;
  let poisonPercent = 0;
  const notes: { skillId: string; text: string; countered: boolean }[] = [];
  const eligible = monster.skills.filter((skill) =>
    skill.effects.some(
      (e) => e.when !== "outnumbering" || count > members.length,
    ),
  );
  const score = (skill: (typeof monster.skills)[number]) =>
    skill.effects.reduce(
      (n, e) =>
        n +
        (e.kind === "stat-percent"
          ? Math.abs((monster.stats[e.stat] * e.percent) / 100)
          : e.kind === "poison"
            ? (e.percent *
                Math.max(
                  100,
                  ...members.map((m) => adventurerBattleStats(m).hp),
                )) /
              100
            : e.kind === "party-stat-percent"
              ? Math.abs(e.percent) / 10
              : e.points * 2),
      0,
    );
  const choose = (category: string) =>
    eligible
      .filter((s) => monsterSkillCategory(s) === category)
      .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))[0];
  const attackSkill = choose("Attack"),
    specialSkill = choose("Special");
  const selectedSkills = [
    ...eligible.filter((s) => monsterSkillCategory(s) === "Passive"),
    ...[attackSkill, specialSkill].filter(
      (s): s is (typeof monster.skills)[number] => !!s,
    ),
  ];
  for (const skill of selectedSkills) {
    for (const effect of skill.effects) {
      if (effect.when === "outnumbering" && count <= members.length) continue;
      if (effect.kind === "stat-percent") {
        bonuses[effect.stat] = (bonuses[effect.stat] ?? 0) + effect.percent;
        notes.push({
          skillId: skill.id,
          text: `${skill.name}: ${battleLabels[effect.stat]} +${effect.percent}%.`,
          countered: false,
        });
      } else if (effect.kind === "poison") {
        const strength =
          Math.max(
            0,
            ...members.map((m) =>
              Math.max(
                0,
                ...equippedSkills(m).map(
                  (s) =>
                    (s.effects.partyPoisonReduction ?? 0) *
                    (s.kind === "active" ? (supportShares?.get(m.id) ?? 1) : 1),
                ),
              ),
            ),
          ) / 100;
        const countered = strength > 0;
        const remaining = effect.percent * (1 - strength);
        poisonPercent += remaining;
        notes.push({
          skillId: skill.id,
          text: `${skill.name}: poison ${remaining.toFixed(1)}% HP poison exposure${countered ? ` · reduced by equipped skills` : ""}.`,
          countered,
        });
      } else if (effect.kind === "party-stat-percent") {
        const tag = effectCounterTag(effect);
        const strength =
          Math.max(
            0,
            ...members.flatMap((m) =>
              equippedSkills(m).map(
                (s) =>
                  (s.effects.counters?.[tag] ?? 0) *
                  (s.kind === "active" ? (supportShares?.get(m.id) ?? 1) : 1),
              ),
            ),
          ) * effect.counter.mitigation;
        const countered = strength > 0;
        const remaining = effect.percent * (1 - strength);
        partyModifiers[effect.stat] =
          (partyModifiers[effect.stat] ?? 0) + remaining;
        notes.push({
          skillId: skill.id,
          text: `${skill.name}: party ${effect.stat} ${remaining}%${countered ? ` · reduced by equipped skills` : ""}.`,
          countered,
        });
      } else {
        const tag = effectCounterTag(effect);
        const strength =
          Math.max(
            0,
            ...members.flatMap((m) =>
              equippedSkills(m).map(
                (s) =>
                  (s.effects.counters?.[tag] ?? 0) *
                  (s.kind === "active" ? (supportShares?.get(m.id) ?? 1) : 1),
              ),
            ),
          ) * effect.counter.mitigation;
        const countered = strength > 0;
        const remaining = effect.points * (1 - strength);
        pressure += remaining;
        notes.push({
          skillId: skill.id,
          text: countered
            ? `${skill.name}: pressure reduced to ${remaining} by equipped skills.`
            : `${skill.name}: pressure ${remaining} points; consider ${counterSkillExamples[tag]}.`,
          countered,
        });
      }
    }
  }
  for (const stat of Object.keys(bonuses) as (keyof BattleStats)[]) {
    stats[stat] = Math.round(stats[stat] * (1 + bonuses[stat]! / 100));
  }
  const attackType = attackSkill?.effects.some(
    (e) => e.kind === "stat-percent" && e.stat === "magic",
  )
    ? "magic"
    : attackSkill?.effects.some(
          (e) =>
            e.kind === "poison" ||
            (e.kind === "stat-percent" && e.stat === "attack"),
        )
      ? "physical"
      : stats.magic > stats.attack
        ? "magic"
        : "physical";
  return {
    stats,
    pressure,
    notes,
    poisonPercent,
    partyModifiers,
    attackType,
    attackPower: attackType === "magic" ? stats.magic : stats.attack,
    skillIds: selectedSkills.map((s) => s.id),
  };
}

export function encounterAdvantage(
  members: Adventurer[],
  request: GuildRequest,
) {
  const monster = request.encounter && monsterById(request.encounter.monsterId);
  if (!monster || !members.length) return 0;
  const profile = encounterSkillProfile(
    monster,
    request.encounter!.count,
    members,
  );
  const enemy = profile.stats;
  const stats = members.map(adventurerBattleStats);
  const attack =
    stats.reduce((sum, entry) => sum + entry.attack, 0) / stats.length;
  const magic =
    stats.reduce((sum, entry) => sum + entry.magic, 0) / stats.length;
  const physical = (attack - enemy.defense) / 12;
  const magical = (magic - enemy.resistance) / 12;
  const average = (key: keyof BattleStats) =>
    stats.reduce((sum, entry) => sum + entry[key], 0) / stats.length;
  const incoming =
    Math.max(5, enemy.attack - average("defense") * 0.4) +
    Math.max(0, enemy.magic - average("resistance") * 0.4);
  const endurance =
    (average("hp") - enemy.hp - incoming * request.encounter!.count) / 90;
  const tempo = (average("speed") - enemy.speed) / 30;
  const support = members.some((member) => member.job === "Priest") ? 2 : 0;
  const area =
    monster.grouping === "Pack" &&
    members.some((member) => member.job === "Mage")
      ? 3
      : 0;
  const pressure = Math.max(0, (request.encounter!.count - members.length) * 2);
  return Math.max(
    -15,
    Math.min(
      12,
      Math.round(
        (physical + magical) / 2 +
          endurance +
          tempo +
          support +
          area -
          profile.pressure -
          pressure,
      ),
    ),
  );
}
