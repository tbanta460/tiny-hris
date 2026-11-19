import { battleLabels } from "@/Data/monsters";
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
        {boss ? "Penjaga lantai" : "Penghuni lantai"}
      </span>
      <h3>
        {monster.name}
        {count > 1 ? ` ×${count}` : ""}
      </h3>
      <div className="dungeon-tags">
        {monster.traits.map((trait) => (
          <Badge
            key={trait}
            tone={
              trait === "Racun"
                ? "green"
                : trait === "Terbang"
                  ? "blue"
                  : "neutral"
            }
          >
            {trait}
          </Badge>
        ))}
      </div>
      <p>{monster.weakness}</p>
      <details className="c-fold">
        <summary>Stat & kemampuan</summary>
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
            <p>{skill.description}</p>
          </div>
        ))}
        <small>
          {monster.combat.movement === "flying"
            ? `Terbang · Jarak ${monster.combat.distance} m`
            : monster.combat.distance
              ? `Jarak ${monster.combat.distance} m`
              : "Pertarungan jarak dekat"}{" "}
          ·{" "}
          {monster.remains === "crystal"
            ? "Meninggalkan kristal"
            : "Meninggalkan bangkai"}
        </small>
      </details>
    </article>
  );
}
