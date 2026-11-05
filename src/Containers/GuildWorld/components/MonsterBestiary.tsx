import { battleLabels, monsterById, monsters } from "@/Data/monsters";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { locationById } from "@/Data/world";
import { Badge } from "@/Components/GuildUI";
import { Gem, Skull, Swords } from "lucide-react";

export default function MonsterBestiary() {
  const state = useGuildPrototypeStore();
  return (
    <>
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
            <p>{monster.behavior}</p>
            <dl className="w-battle-stats">
              {Object.entries(battleLabels).map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{monster.stats[key as keyof typeof battleLabels]}</dd>
                </div>
              ))}
            </dl>
            <div className="w-monster-skills">
              {monster.skills.map((skill) => (
                <Badge key={skill}>{skill}</Badge>
              ))}
            </div>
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
                  {monster.diseaseRisk
                    ? "Risiko penyakit setelah 3 hari terlantar"
                    : "Penanganan sisa pertempuran tersedia lewat permintaan"}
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
