"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, Badge } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  forestZones,
  forestZone,
  forestTierLabel,
  forestTier,
  forestStageLabel,
} from "@/Data/forests";
import { calendarLabel, calendarAt } from "@/Data/calendar";
import { monsterById } from "@/Data/monsters";
import type { ForestZoneId } from "@/Types/forest";
import type { AttackTier } from "@/Types/monsterAttack";
import "@/Components/GuildWorld/forest.css";

export default function ForestControls() {
  const state = useGuildPrototypeStore();
  const [zoneId, setZoneId] = useState<ForestZoneId>("mistwood");
  const [tier, setTier] = useState<AttackTier>("low");
  const [dryness, setDryness] = useState(85);
  const system = state.forests;
  if (!system) return null;
  const current = forestZone(zoneId)!;
  const date = calendarAt(state.day);
  const schedule = system.schedule.filter(
    (entry) => entry.seasonKey === `${date.year}-${date.seasonIndex}`,
  );
  return (
    <section
      className="g-panel a-controls forest-debug"
      aria-label="Admin kebakaran hutan"
    >
      <span className="g-eyebrow">HABITAT & KEBAKARAN</span>
      <h2>Uji kebakaran hutan</h2>
      <p>
        Musim Panas menjadi peluang utama. Pemicu admin melewati syarat musim,
        kekeringan, dan jeda; populasi habitat tetap dihitung.
      </p>
      <div className="a-form">
        <label>
          Zona hutan
          <select
            value={zoneId}
            onChange={(event) => setZoneId(event.target.value as ForestZoneId)}
          >
            {forestZones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tingkat kebakaran
          <select
            value={tier}
            onChange={(event) => setTier(event.target.value as AttackTier)}
          >
            {Object.entries(forestTierLabel).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="a-inline-actions">
        <Button
          disabled={state.busy}
          onClick={() => state.runCommand(["adminForestFire", zoneId, tier])}
        >
          Picu kebakaran sekarang
        </Button>
        <Button
          variant="secondary"
          disabled={state.busy}
          onClick={state.nextDay}
        >
          Lanjut 1 hari
        </Button>
        <Link
          className="g-button g-button-secondary"
          href={`/world/${current.locationId}`}
        >
          Lihat habitat & permintaan
        </Link>
      </div>
      <details className="c-fold">
        <summary>Kondisi kering & populasi zona</summary>
        <p>
          {system.weather === "rain" ? "Hujan" : "Kering"} · {system.dryDays}{" "}
          hari tanpa hujan · Kekeringan{" "}
          {system.zones[zoneId].dryness.toFixed(0)}%
        </p>
        <div className="a-form">
          <label>
            Kekeringan pengujian (%)
            <input
              type="number"
              min={0}
              max={100}
              value={dryness}
              onChange={(event) => setDryness(Number(event.target.value))}
            />
          </label>
          <Button
            variant="secondary"
            disabled={
              state.busy ||
              !Number.isInteger(dryness) ||
              dryness < 0 ||
              dryness > 100
            }
            onClick={() =>
              state.runCommand(["adminForestDryness", zoneId, dryness])
            }
          >
            Terapkan kondisi kering
          </Button>
        </div>
        <ul className="forest-residents">
          {current.residents.map((resident) => (
            <li key={resident.monsterId}>
              <strong>
                {monsterById(resident.monsterId)?.name} ·{" "}
                {system.zones[zoneId].population[resident.monsterId]} tersisa
              </strong>
              <p>{resident.response}</p>
            </li>
          ))}
        </ul>
      </details>
      <div className="forest-debug-events">
        {system.fires
          .filter((fire) => fire.status !== "resolved")
          .map((fire) => (
            <article className="forest-debug-event" key={fire.id}>
              <h3>
                {forestZone(fire.zoneId)!.name}{" "}
                <Badge tone={fire.status === "burning" ? "rust" : "green"}>
                  {forestStageLabel[fire.status]}
                </Badge>
              </h3>
              <p>
                Api {fire.intensity.toFixed(0)}% (
                {fire.intensity
                  ? forestTierLabel[forestTier(fire.intensity)]
                  : "Padam"}
                ) · Kerusakan {system.zones[fire.zoneId].damage.toFixed(1)}% ·
                Tekanan migrasi {fire.pressure.toFixed(0)}%
              </p>
              <p>
                Mulai {calendarLabel(fire.startDay)} ·{" "}
                {fire.forced ? "Pemicu admin" : "Jadwal musim"}
                {fire.migrationId ? " · Kawanan migrasi sudah tercatat" : ""}
              </p>
              <div className="a-inline-actions">
                <Button
                  variant="secondary"
                  disabled={
                    state.busy ||
                    fire.status !== "burning" ||
                    !!fire.migrationId
                  }
                  onClick={() =>
                    state.runCommand(["adminForestMigration", fire.id])
                  }
                >
                  Picu migrasi habitat
                </Button>
                <Button
                  variant="secondary"
                  disabled={
                    state.busy ||
                    !["burning", "contained"].includes(fire.status)
                  }
                  onClick={() =>
                    state.runCommand(["adminExtinguishForest", fire.id])
                  }
                >
                  Padamkan tanpa EXP
                </Button>
              </div>
            </article>
          ))}
      </div>
      {system.migrations.length ? (
        <details className="c-fold">
          <summary>Kawanan migrasi ({system.migrations.length})</summary>
          <div className="a-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Asal</th>
                  <th>Monster</th>
                  <th>Jumlah</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {system.migrations.map((group) => (
                  <tr key={group.id}>
                    <td>{forestZone(group.zoneId)!.name}</td>
                    <td>{monsterById(group.monsterId)?.name}</td>
                    <td>{group.count}</td>
                    <td>
                      {group.status === "moving"
                        ? "Bergerak / perbatasan"
                        : group.status === "attacking"
                          ? "Menyerang permukiman"
                          : "Ditangani"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
      <details className="c-fold">
        <summary>Jadwal kebakaran musim ini ({schedule.length})</summary>
        <p>
          Daftar calon event tersimpan sekali. Api baru muncul jika tanggal dan
          kondisi kering terpenuhi. Sakelar jadwal event juga mengatur pemicu
          ini.
        </p>
        {schedule.length ? (
          <div className="a-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Zona</th>
                  <th>Tingkat</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((entry) => (
                  <tr key={entry.id}>
                    <td>{calendarLabel(entry.plannedDay)}</td>
                    <td>{forestZone(entry.zoneId)!.name}</td>
                    <td>{forestTierLabel[entry.tier]}</td>
                    <td>
                      {
                        {
                          scheduled: "Terjadwal",
                          active: "Berjalan",
                          done: "Padam",
                          skipped: "Dilewati",
                        }[entry.status]
                      }
                      {entry.reason ? <small> · {entry.reason}</small> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Tidak ada calon kebakaran untuk musim ini.</p>
        )}
      </details>
    </section>
  );
}
