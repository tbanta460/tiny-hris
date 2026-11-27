"use client";
import {
  monsterSkillCategory,
  monsterSkillDescription,
} from "@/Data/monsterSkillEffects";
import { useState } from "react";
import { battleLabels, monsterById, monsterTierLabels } from "@/Data/monsters";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { locationById, needLabels } from "@/Data/world";
import { Badge } from "@/Components/GuildUI";
import { forestZones } from "@/Data/forests";
import { Gem, Skull, Swords } from "lucide-react";

import { useMonstersQuery } from "@/Stores/api/catalog/useMonstersQuery";

export default function MonsterBestiary() {
  const state = useGuildData();
  const query = useMonstersQuery(state.account.id);
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState("");
  const [family, setFamily] = useState("");
  const catalog = query.data ?? [];
  const families = [
    ...new Set(
      catalog.flatMap(({ family }) =>
        typeof family === "string" && family.trim() ? [family] : [],
      ),
    ),
  ].sort();
  const monsters = catalog
    .filter(
      (monster) =>
        (!tier || monster.tier === Number(tier)) &&
        (!family || monster.family === family) &&
        `${monster.name} ${monster.traits.join(" ")}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
  return (
    <>
      {query.isPending ? <p role="status">Opening bestiary…</p> : null}
      {query.error ? <p role="alert">{query.error.message}</p> : null}
      <div className="w-bestiary-filters">
        <label>
          Search monsters
          <input
            type="search"
            value={search}
            placeholder="Name or trait…"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Species tier
          <select
            value={tier}
            onChange={(event) => setTier(event.target.value)}
          >
            <option value="">All tiers</option>
            {Object.entries(monsterTierLabels).map(([value, label]) => (
              <option key={value} value={value}>
                Tier {value} · {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Family
          <select
            value={family}
            onChange={(event) => setFamily(event.target.value)}
          >
            <option value="">All families</option>
            {families.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!query.isPending && !query.error ? (
        <p className="g-section-note">
          {monsters.length} of {catalog.length} species
        </p>
      ) : null}
      <div className="w-bestiary-grid">
        {monsters.map((monster) => (
          <details className="game-bestiary-entry" key={monster.id}>
            <summary>
              <div className="w-monster-heading">
                <Swords size={24} />
                <div>
                  <span>
                    {monster.family} · {monster.element} · {monster.grouping}
                  </span>
                  <h2>{monster.name}</h2>
                </div>
              </div>
            </summary>
            <div className="game-bestiary-body">
              <p>
                <Badge
                  tone={
                    monster.tier >= 4
                      ? "rust"
                      : monster.tier === 3
                        ? "violet"
                        : "gold"
                  }
                >
                  Tier {monster.tier} · {monsterTierLabels[monster.tier]}
                </Badge>{" "}
                <Badge tone="neutral">{monster.temperament.disposition}</Badge>
              </p>
              <p>{monster.behavior}</p>
              <p>
                <strong>Position:</strong>{" "}
                {monster.combat.movement === "flying" ? "Flying" : "Ground"}
                {monster.combat.distance
                  ? ` · Target distance ${monster.combat.distance} m`
                  : " · Melee range"}
              </p>
              <p>
                <strong>Traits:</strong> {monster.traits.join(" · ")}
                <br />
                <strong>Habitat:</strong>{" "}
                {monster.habitatDescription ??
                  monster.habitats
                    .map((id) => locationById(id)?.name ?? id)
                    .join(", ")}
                <br />
                <strong>Motivation:</strong> {monster.temperament.motivation}
              </p>
              {forestZones.some((zone) =>
                zone.residents.some(
                  (resident) => resident.monsterId === monster.id,
                ),
              ) ? (
                <p>
                  <strong>Forest zones:</strong>{" "}
                  {forestZones
                    .filter((zone) =>
                      zone.residents.some(
                        (resident) => resident.monsterId === monster.id,
                      ),
                    )
                    .map(
                      (zone) =>
                        `${zone.name} (${state.forests?.zones[zone.id].population[monster.id] ?? zone.residents.find((resident) => resident.monsterId === monster.id)!.population})`,
                    )
                    .join(" · ")}
                </p>
              ) : null}
              <dl className="w-battle-stats">
                {Object.entries(battleLabels).map(([key, label]) => (
                  <div key={key}>
                    <dt>{label}</dt>
                    <dd>{monster.stats[key as keyof typeof battleLabels]}</dd>
                  </div>
                ))}
              </dl>
              <details className="w-monster-details">
                <summary>Skills and counterplay</summary>
                <ul>
                  {monster.skills.map((skill) => (
                    <li key={skill.id}>
                      <strong>{skill.name}</strong>
                      <p>
                        {monsterSkillCategory(skill)} ·{" "}
                        {monsterSkillDescription(skill)}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
              <details className="w-monster-details">
                <summary>Potential community impact</summary>
                <ul>
                  {monster.worldEffects.map((effect) => (
                    <li key={effect.id}>
                      <strong>{effect.name}</strong>
                      <p>
                        {effect.affectedNeeds
                          .map((area) => needLabels[area])
                          .join(" · ")}
                      </p>
                      <p>{effect.description}</p>
                    </li>
                  ))}
                </ul>
              </details>
              <p>
                <strong>Team considerations</strong>
                <br />
                {monster.weakness}
              </p>
              <div className="w-death-type">
                {monster.remains === "corpse" ? (
                  <Skull size={17} />
                ) : (
                  <Gem size={17} />
                )}
                <span>
                  {monster.remains === "corpse"
                    ? "Leaves a corpse"
                    : "Crystallizes on death"}
                  <small>
                    {monster.aftermath.hazard
                      ? `Disease risk after ${monster.aftermath.hazard.delayDays} days unattended`
                      : "Battlefield cleanup is available through requests"}
                    <br />
                    {monster.aftermath.cleanup}
                  </small>
                </span>
              </div>
            </div>
          </details>
        ))}
      </div>
      {!query.isPending && !query.error && !monsters.length ? (
        <p>No monsters match these filters.</p>
      ) : null}
      <section className="g-panel w-remains-log">
        <h2>Recorded battle remains</h2>
        {state.world.remains.length ? (
          state.world.remains.map((remains) => (
            <div key={remains.id}>
              <span>
                {monsterById(remains.monsterId)?.name} ×{remains.count} ·{" "}
                {locationById(remains.locationId)?.name}
              </span>
              <strong>
                {remains.handledDay === undefined
                  ? "Awaiting cleanup"
                  : "Handled on day " + remains.handledDay}
              </strong>
            </div>
          ))
        ) : (
          <p>
            {" "}
            Records appear after teams defeat monsters or a chapter leaves
            battle remains.{" "}
          </p>
        )}
      </section>
    </>
  );
}
