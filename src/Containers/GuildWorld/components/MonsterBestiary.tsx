import { battleLabels, monsterById } from "@/Data/monsters";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { locationById, needLabels } from "@/Data/world";
import { Badge } from "@/Components/GuildUI";
import { forestZones } from "@/Data/forests";
import { Gem, Skull, Swords } from "lucide-react";

import { useMonstersQuery } from "@/Stores/api/catalog/useMonstersQuery";

export default function MonsterBestiary() {
  const state = useGuildData();
  const query = useMonstersQuery(state.account.id);
  const monsters = query.data ?? [];
  return (
    <>
      {query.isPending ? <p role="status">Membuka bestiari…</p> : null}
      {query.error ? <p role="alert">{query.error.message}</p> : null}
      <div className="w-bestiary-grid">
        {monsters.map((monster) => (
          <article className="g-panel w-monster-card" key={monster.id}>
            <div className="w-monster-heading">
              <Swords size={24} />
              <div>
                <span>
                  {monster.element} · {monster.grouping}
                </span>
                <h2>{monster.name}</h2>
              </div>
            </div>
            <p>
              <Badge tone="gold">Data dummy</Badge> {monster.role}
            </p>
            <p>{monster.behavior}</p>
            <p>
              <strong>Posisi:</strong>{" "}
              {monster.combat.movement === "flying" ? "Terbang" : "Darat"}
              {monster.combat.distance
                ? ` · Jarak target ${monster.combat.distance} m`
                : " · Jarak dekat"}
            </p>
            <p>
              <strong>Sifat:</strong> {monster.traits.join(" · ")}
              <br />
              <strong>Habitat:</strong>{" "}
              {monster.habitats
                .map((id) => locationById(id)?.name ?? id)
                .join(", ")}
              <br />
              <strong>Dorongan:</strong> {monster.temperament.motivation}
              <br />
              <strong>Pendekatan:</strong> {monster.temperament.approach}
            </p>
            {forestZones.some((zone) =>
              zone.residents.some(
                (resident) => resident.monsterId === monster.id,
              ),
            ) ? (
              <p>
                <strong>Zona hutan:</strong>{" "}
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
            <details className="w-monster-details" open>
              <summary>Skill dan penanganan</summary>
              <ul>
                {monster.skills.map((skill) => (
                  <li key={skill.id}>
                    <strong>{skill.name}</strong>
                    <p>{skill.description}</p>
                  </li>
                ))}
              </ul>
            </details>
            <details className="w-monster-details">
              <summary>Potensi dampak ke masyarakat</summary>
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
              <strong>Pertimbangan tim</strong>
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
                  ? "Meninggalkan bangkai"
                  : "Berubah menjadi kristal"}
                <small>
                  {monster.aftermath.hazard
                    ? `Risiko penyakit setelah ${monster.aftermath.hazard.delayDays} hari terlantar`
                    : "Penanganan sisa pertempuran tersedia lewat permintaan"}
                  <br />
                  {monster.aftermath.cleanup}
                </small>
              </span>
            </div>
          </article>
        ))}
      </div>
      <section className="g-panel w-remains-log">
        <h2>Sisa pertempuran yang tercatat</h2>
        {state.world.remains.length ? (
          state.world.remains.map((remains) => (
            <div key={remains.id}>
              <span>
                {monsterById(remains.monsterId)?.name} ×{remains.count} ·{" "}
                {locationById(remains.locationId)?.name}
              </span>
              <strong>
                {remains.handledDay === undefined
                  ? "Menunggu penanganan"
                  : "Ditangani hari " + remains.handledDay}
              </strong>
            </div>
          ))
        ) : (
          <p>
            Catatan akan muncul ketika tim mengalahkan monster atau sebuah
            chapter meninggalkan sisa pertempuran.
          </p>
        )}
      </section>
    </>
  );
}
