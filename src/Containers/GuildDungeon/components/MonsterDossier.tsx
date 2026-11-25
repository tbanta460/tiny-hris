import {
  monsterSkillCategory,
  monsterSkillDescription,
} from "@/Data/monsterSkillEffects";
import { battleLabels, monsterTierLabels } from "@/Data/monsters";
import type { MonsterDefinition } from "@/Types/monster";
import { Badge } from "@/Components/GuildUI";

export default function MonsterDossier({
  monster,
  count,
  boss = false,
}: {
  monster: MonsterDefinition;
  count: number;
  boss?: boolean;
}) {
  return (
    <article className={`dungeon-monster ${boss ? "is-boss" : ""}`}>
      <span className="dungeon-eyebrow">
        {boss ? "Floor guardian" : "Floor inhabitants"}
      </span>
      <h3>
        {monster.name}
        {count > 1 ? ` ×${count}` : ""}
      </h3>
      <div className="dungeon-tags">
        <Badge tone={monster.tier >= 4 ? "rust" : "gold"}>
          Tier {monster.tier} · {monsterTierLabels[monster.tier]}
        </Badge>
        {monster.traits.map((trait) => (
          <Badge
            key={trait}
            tone={
              trait === "Poison"
                ? "green"
                : trait === "Flying"
                  ? "blue"
                  : "neutral"
            }
          >
            {trait}
          </Badge>
        ))}
      </div>
      <p>{monster.behavior}</p>
      <details className="c-fold">
        <summary>Stats & abilities</summary>
        <dl className="dungeon-stats">
          {Object.entries(monster.stats).map(([key, value]) => (
            <div key={key}>
              <dt>{battleLabels[key as keyof typeof battleLabels]}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {monster.skills.map((skill) => (
          <div className="dungeon-skill" key={skill.id}>
            <strong>{skill.name}</strong>
            <p>
              {monsterSkillCategory(skill)} · {monsterSkillDescription(skill)}
            </p>
          </div>
        ))}
        <small>
          {monster.combat.movement === "flying"
            ? `Flying · Distance ${monster.combat.distance} m`
            : monster.combat.distance
              ? `Distance ${monster.combat.distance} m`
              : "Melee encounter"}{" "}
          ·{" "}
          {monster.remains === "crystal"
            ? "Leaves crystals"
            : "Leaves a corpse"}
        </small>
      </details>
    </article>
  );
}
