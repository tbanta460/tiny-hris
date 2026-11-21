import type { AdventurerJob } from "@/Types/guild";
import type { MonsterCombatEffect, MonsterSkill } from "@/Types/monster";
import type { CounterTag } from "@/Types/skills";
export const jobCounterTags: Record<AdventurerJob, CounterTag> = {
  Warrior: "guard",
  Archer: "scout",
  Mage: "disrupt",
  Priest: "ward",
};
export function monsterSkillKind(skill: MonsterSkill): "active" | "passive" {
  return skill.effects.every(
    (e) => e.kind === "stat-percent" && !["attack", "magic"].includes(e.stat),
  )
    ? "passive"
    : "active";
}
export function monsterSkillCategory(
  skill: MonsterSkill,
): "Attack" | "Special" | "Passive" {
  if (monsterSkillKind(skill) === "passive") return "Passive";
  return skill.effects.some(
    (e) =>
      e.kind === "poison" ||
      (e.kind === "stat-percent" && ["attack", "magic"].includes(e.stat)),
  )
    ? "Attack"
    : "Special";
}
export function effectCounterTag(
  effect: Exclude<MonsterCombatEffect, { kind: "stat-percent" }>,
): CounterTag {
  return (
    effect.counter.skill ??
    (effect.kind === "poison" ? "cleanse" : jobCounterTags[effect.counter.job])
  );
}
export const counterSkillExamples: Record<CounterTag, string> = {
  guard: "Shield Wall or Sword Guard",
  scout: "Forest Tracking or Eagle Eye",
  disrupt: "Spell Interrupt or Mana Sense",
  ward: "Sanctuary or Nature Ward",
  cleanse: "Cleanse or Purify",
};
export function monsterSkillDescription(skill: MonsterSkill) {
  return skill.effects
    .map((effect) => {
      const condition =
        effect.when === "outnumbering"
          ? " while monsters outnumber the team"
          : "";
      if (effect.kind === "stat-percent")
        return ["attack", "magic"].includes(effect.stat)
          ? `Uses ${100 + effect.percent}% of ${effect.stat === "magic" ? "Magic" : "Attack"} as ${effect.stat === "magic" ? "magic" : "physical"} attack power${condition}.`
          : `Grants +${effect.percent}% ${effect.stat}${condition}.`;
      const counter = counterSkillExamples[effectCounterTag(effect)];
      if (effect.kind === "poison")
        return `Adds poison exposure equal to ${effect.percent}% maximum HP per enemy group${condition}. Counter with ${counter}; personal poison resistance further reduces damage.`;
      if (effect.kind === "party-stat-percent")
        return `Party ${effect.stat} ${effect.percent}%${condition}. ${counter} reduces this effect by up to ${effect.counter.mitigation * 100}%; personal debuff resistance also applies.`;
      return `Adds ${effect.points} encounter pressure${condition}. ${counter} reduces this pressure by up to ${effect.counter.mitigation * 100}%.`;
    })
    .join(" ");
}
