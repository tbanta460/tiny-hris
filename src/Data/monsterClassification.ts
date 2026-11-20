import type { MonsterDefinition, MonsterTier } from "@/Types/monster";

/** Authoring benchmark only: use unmodified species stats, never group count or guild rank. */
export function classifyMonster(
  monster: Pick<MonsterDefinition, "stats" | "combat" | "skills">,
): MonsterTier {
  const s = monster.stats;
  const poison = monster.skills.reduce(
    (sum, skill) =>
      sum +
      skill.effects.reduce(
        (total, effect) =>
          total + (effect.kind === "poison" ? effect.percent * 5 : 0),
        0,
      ),
    0,
  );
  const score =
    s.hp * 0.15 +
    s.attack * 2 +
    s.defense * 1.5 +
    s.magic * 2 +
    s.resistance +
    s.speed * 0.5 +
    (monster.combat.movement === "flying" ? 10 : 0) +
    (monster.combat.distance > 2 ? 8 : 0) +
    poison;
  return score < 45
    ? 1
    : score < 120
      ? 2
      : score < 320
        ? 3
        : score < 950
          ? 4
          : 5;
}
