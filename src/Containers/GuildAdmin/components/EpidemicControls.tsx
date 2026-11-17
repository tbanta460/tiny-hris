"use client";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { attackProfiles, attackTiers } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import { calendarLabel } from "@/Data/calendar";
import { waterIntake, epidemicLabel } from "@/Data/epidemic";
import type { AttackRegion, AttackTier } from "@/Types/monsterAttack";

export default function EpidemicControls() {
  const state = useGuildPrototypeStore();
  const [region, setRegion] = useState<AttackRegion>("alderfall");
  const [tier, setTier] = useState<AttackTier>("low");
  const [site, setSite] = useState("west-fields");
  const [monster, setMonster] = useState("thorn-wolf");
  if (!state.epidemics) return null;
  return (
    <section className="g-panel a-controls epidemic-debug">
      <h2>Uji wabah air</h2>
      <p>
        Picu pencemaran langsung atau tinggalkan sisa monster untuk menguji
        pencegahan. Jadwal mengikuti sakelar event yang sama dengan serangan
        monster.
      </p>
      <div className="a-form">
        <label>
          Wilayah wabah
          <select
            value={region}
            onChange={(event) => {
              const id = event.target.value as AttackRegion;
              setRegion(id);
              setSite(waterIntake[id]);
            }}
          >
            {attackProfiles.map((item) => (
              <option key={item.id} value={item.id}>
                {locationById(item.id)!.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tingkat wabah
          <select
            value={tier}
            onChange={(event) => setTier(event.target.value as AttackTier)}
          >
            {Object.entries(attackTiers).map(([id, item]) => (
              <option key={id} value={id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Button
        disabled={state.busy}
        onClick={() => state.runCommand(["adminOutbreak", region, tier])}
      >
        Picu wabah sekarang
      </Button>
      <hr />
      <div className="a-form">
        <label>
          Tempat sisa monster
          <select
            value={site}
            onChange={(event) => setSite(event.target.value)}
          >
            {locationById(region)!.sites.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Jenis sisa
          <select
            value={monster}
            onChange={(event) => setMonster(event.target.value)}
          >
            <option value="thorn-wolf">Serigala Duri · bangkai</option>
            <option value="stone-boar">Babi Hutan Batu · bangkai</option>
            <option value="marsh-slime">Slime Rawa · kristal</option>
          </select>
        </label>
      </div>
      <Button
        variant="secondary"
        disabled={state.busy}
        onClick={() =>
          state.runCommand(["adminRemains", region, site, monster])
        }
      >
        Tambahkan sisa monster uji
      </Button>
      <ul>
        {state.epidemics.outbreaks
          .filter((item) => item.status !== "resolved")
          .map((item) => (
            <li key={item.id}>
              <strong>
                {locationById(item.regionId)!.name} · {epidemicLabel(item)}
              </strong>
              <p>
                Kontaminasi {item.contamination}% · Beban penyakit{" "}
                {item.illness}% · {item.sources.length} sumber
              </p>
              <Button
                variant="secondary"
                disabled={state.busy}
                onClick={() =>
                  state.runCommand(["adminResolveEpidemic", item.id])
                }
              >
                Akhiri wabah tanpa EXP
              </Button>
            </li>
          ))}
      </ul>
      <details className="c-fold">
        <summary>Jadwal wabah</summary>
        <ul>
          {state.epidemics.schedule.map((entry) => (
            <li key={entry.id}>
              {calendarLabel(entry.plannedDay)} ·{" "}
              {locationById(entry.regionId)!.name} · {entry.status}
              {entry.reason ? ` · ${entry.reason}` : ""}
            </li>
          ))}
        </ul>
        {!state.epidemics.schedule.length ? (
          <p>Tidak ada wabah terjadwal pada musim ini.</p>
        ) : null}
      </details>
    </section>
  );
}
