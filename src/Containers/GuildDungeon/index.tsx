"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LockKeyhole,
  Swords,
  Gem,
} from "lucide-react";
import { Badge, Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  dungeonFloors,
  dungeonFloor,
  dungeonDropChances,
  dungeonCost,
  dungeonJourney,
  highestDungeonFloor,
} from "@/Data/dungeon";
import MonsterDossier from "./components/MonsterDossier";
import DungeonDispatch from "./components/DungeonDispatch";
import RunStatus from "./components/RunStatus";
import "./dungeon.css";

export default function GuildDungeonContainer() {
  const state = useGuildPrototypeStore();
  const [selection, setSelection] = useState(1);
  const [preparing, setPreparing] = useState(false);
  const highest = highestDungeonFloor(state);
  const selected = Math.min(selection, highest);
  const floor = dungeonFloor(selected)!;
  const chances = dungeonDropChances(selected);
  const ordinaryChances = dungeonDropChances(selected, false);
  const journey = dungeonJourney(state);
  const active = state.dungeon?.runs.find((run) => run.phase !== "completed");
  const history = [...(state.dungeon?.runs ?? [])]
    .reverse()
    .filter((run) => run.phase === "completed")
    .slice(0, 3);
  const known = state.world.discovered.silverdeep !== undefined;
  const cleared = Object.keys(state.dungeon?.clearedFloors ?? {}).length;
  return (
    <div className="dungeon-page">
      <Link href="/dashboard#peta-wilayah" className="guild-back-link">
        <ArrowLeft size={14} /> Peta Wilayah
      </Link>
      <header className="dungeon-heading">
        <div>
          <span className="dungeon-eyebrow">DUNGEON · VALENWOOD</span>
          <h1>Celah Silverdeep</h1>
          <p>
            Sepuluh lantai. Sepuluh penjaga. Susun tim untuk menembus
            kedalamannya.
          </p>
        </div>
        <span className="dungeon-progress">
          <Gem size={17} />
          <strong>
            {cleared}
            <small>/10 lantai ditaklukkan</small>
          </strong>
        </span>
      </header>
      {!known ? (
        <section className="g-panel">
          <h2>Jalur belum terbuka</h2>
          <p>Temukan Silverdeep sebelum mengirim ekspedisi.</p>
        </section>
      ) : (
        <>
          {active ? (
            <RunStatus run={active} members={state.members} day={state.day} />
          ) : null}
          <div className="dungeon-layout">
            <nav className="dungeon-floors" aria-label="Lantai Silverdeep">
              {dungeonFloors.map((entry) => {
                const locked = entry.number > highest;
                const defeated =
                  state.dungeon?.clearedFloors[String(entry.number)] !==
                  undefined;
                return (
                  <button
                    type="button"
                    key={entry.number}
                    disabled={locked}
                    aria-current={
                      entry.number === selected ? "true" : undefined
                    }
                    className={`${entry.number === selected ? "is-selected" : ""} ${defeated ? "is-cleared" : ""}`}
                    onClick={() => setSelection(entry.number)}
                  >
                    <span className="dungeon-floor-number">
                      {locked ? (
                        <LockKeyhole size={15} />
                      ) : defeated ? (
                        <Check size={15} />
                      ) : (
                        entry.number.toString().padStart(2, "0")
                      )}
                    </span>
                    <span>
                      <strong>Lantai {entry.number}</strong>
                      <small>
                        {locked
                          ? `Kalahkan bos lantai ${entry.number - 1}`
                          : defeated
                            ? "Ditaklukkan · Bisa diulang"
                            : "Terbuka · Belum ditaklukkan"}
                      </small>
                    </span>
                    {!locked ? <ArrowRight size={13} /> : null}
                  </button>
                );
              })}
            </nav>
            <section
              className="dungeon-floor-detail"
              aria-labelledby="dungeon-floor-title"
            >
              <header>
                <div>
                  <span className="dungeon-eyebrow">LANTAI {selected}</span>
                  <h2 id="dungeon-floor-title">{floor.name}</h2>
                </div>
                <Badge
                  tone={
                    state.dungeon?.clearedFloors[String(selected)] !== undefined
                      ? "green"
                      : "gold"
                  }
                >
                  {state.dungeon?.clearedFloors[String(selected)] !== undefined
                    ? "Ditaklukkan"
                    : "Belum ditaklukkan"}
                </Badge>
              </header>
              <div className="dungeon-encounters">
                <MonsterDossier
                  monster={floor.inhabitants}
                  count={floor.count}
                />
                <MonsterDossier monster={floor.boss} count={1} boss />
              </div>
              <section className="dungeon-rewards">
                <h3>
                  <Gem size={16} /> Hasil penjelajahan
                </h3>
                <p>
                  Bos menjatuhkan 1 perlengkapan untuk tim. Penghuni lantai
                  berpeluang 35% menjatuhkan 1 perlengkapan tambahan.
                </p>
                <div className="dungeon-drop-chances">
                  {Object.entries(chances).map(([rarity, chance]) => (
                    <div key={rarity}>
                      <span>{rarity}</span>
                      <strong>{chance}%</strong>
                      <small>Drop bos</small>
                    </div>
                  ))}
                </div>
                <details className="c-fold">
                  <summary>Drop penghuni & pembagian hasil</summary>
                  <p>
                    Kualitas perlengkapan jika jatuh:{" "}
                    {Object.entries(ordinaryChances)
                      .map(([rarity, chance]) => `${rarity} ${chance}%`)
                      .join(" · ")}
                    .
                  </p>
                  <p>
                    Hasil yang diperoleh tetap dibawa pulang saat mundur, selama
                    ada anggota yang selamat. Setelah kembali, bagikan
                    perlengkapan kepada anggota ekspedisi melalui menu
                    Perlengkapan.
                  </p>
                  <p>
                    Anggota mendapat pengalaman dari pertarungan yang
                    dimenangkan. Koin dibagi 70% untuk guild dan 30% untuk
                    anggota yang kembali.
                  </p>
                </details>
                {selected === 10 ? (
                  <p className="dungeon-special">
                    Penaklukan pertama: Liontin Jantung Silverdeep · Langka.
                  </p>
                ) : null}
              </section>
              <footer className="dungeon-floor-actions">
                <div>
                  <strong>
                    Estimasi {journey ? journey.roundTripDays + 2 : "—"} hari
                  </strong>
                  <small>
                    {selected < 10
                      ? `Kalahkan bos untuk membuka lantai ${selected + 1}.`
                      : "Taklukkan penjaga terakhir Silverdeep."}
                  </small>
                </div>
                <Button
                  disabled={
                    state.busy ||
                    state.revision === null ||
                    !!active ||
                    !journey ||
                    state.gold < dungeonCost(selected)
                  }
                  onClick={() => setPreparing(true)}
                >
                  <Swords size={15} /> Siapkan tim · {dungeonCost(selected)} G
                </Button>
              </footer>
            </section>
          </div>
          {active ? (
            <p className="dungeon-muted">
              Satu tim dapat menjelajahi Silverdeep pada satu waktu. Tunggu tim
              kembali untuk ekspedisi berikutnya.
            </p>
          ) : null}
          {history.length ? (
            <details className="dungeon-history">
              <summary>Ekspedisi sebelumnya</summary>
              <div>
                {history.map((run) => (
                  <RunStatus
                    key={run.id}
                    run={run}
                    members={state.members}
                    day={state.day}
                  />
                ))}
              </div>
            </details>
          ) : null}
        </>
      )}
      {preparing && known && !active ? (
        <DungeonDispatch
          key={`${selected}-${state.resetGeneration}`}
          floor={selected}
          onClose={() => setPreparing(false)}
        />
      ) : null}
    </div>
  );
}
