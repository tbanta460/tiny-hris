import type { Adventurer, BattleStats, GuildRequest } from "@/Types/guild";
import type { MonsterDefinition } from "@/Types/monster";
import { starterBattleStats, usesStarterScale } from "./memberBalance";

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
  if (usesStarterScale(member)) return starterBattleStats(member);
  const { strength, agility, vitality, intelligence, willpower, perception } =
    member.attributes;
  return {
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
  };
}

export function encounterSkillProfile(
  monster: MonsterDefinition,
  count: number,
  members: Adventurer[],
) {
  const stats = { ...monster.stats };
  const bonuses: Partial<Record<keyof BattleStats, number>> = {};
  const partyModifiers: Partial<Record<"attack" | "magic" | "speed", number>> =
    {};
  let pressure = 0;
  let poisonPercent = 0;
  const notes: { skillId: string; text: string; countered: boolean }[] = [];
  for (const skill of monster.skills) {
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
        const countered = members.some(
          (member) => member.job === effect.counter.job,
        );
        const remaining =
          effect.percent * (countered ? 1 - effect.counter.mitigation : 1);
        poisonPercent += remaining;
        notes.push({
          skillId: skill.id,
          text: `${skill.name}: poison ${remaining.toFixed(1)}% HP per round${countered ? ` · mitigated by ${effect.counter.job}` : ""}.`,
          countered,
        });
      } else if (effect.kind === "party-stat-percent") {
        const countered = members.some(
          (member) => member.job === effect.counter.job,
        );
        const remaining =
          effect.percent * (countered ? 1 - effect.counter.mitigation : 1);
        partyModifiers[effect.stat] =
          (partyModifiers[effect.stat] ?? 0) + remaining;
        notes.push({
          skillId: skill.id,
          text: `${skill.name}: party ${effect.stat} ${remaining}%${countered ? ` · mitigated by ${effect.counter.job}` : ""}.`,
          countered,
        });
      } else {
        const countered = members.some(
          (member) => member.job === effect.counter.job,
        );
        const remaining =
          effect.points * (countered ? 1 - effect.counter.mitigation : 1);
        pressure += remaining;
        notes.push({
          skillId: skill.id,
          text: countered
            ? `${skill.name}: countered by ${effect.counter.job}.`
            : `${skill.name}: pressure ${remaining} points; consider ${effect.counter.job}.`,
          countered,
        });
      }
    }
  }
  for (const stat of Object.keys(bonuses) as (keyof BattleStats)[]) {
    stats[stat] = Math.round(stats[stat] * (1 + bonuses[stat]! / 100));
  }
  return { stats, pressure, notes, poisonPercent, partyModifiers };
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
