"use client";
import { useState } from "react";
import { monsters } from "@/Data/monsters";
import { Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  attackProfiles,
  attackTiers,
  guildLevel,
  profileFor,
} from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import type { AttackRegion, AttackTier } from "@/Types/monsterAttack";

export default function AttackControls() {
  const state = useGuildPrototypeStore();
  const [region, setRegion] = useState<AttackRegion>("alderfall");
  const [site, setSite] = useState("west-fields");
  const [tier, setTier] = useState<AttackTier>("low");
  const [level, setLevel] = useState(1);
  const [monster, setMonster] = useState("thorn-wolf");
  const system = state.eventSystem!;
  return (
    <section className="g-panel a-controls">
      <span className="g-eyebrow">KONTROL PENGUJIAN</span>
      <h2>Picu serangan monster</h2>
      <p>
        Lewati syarat jadwal, jeda, dan level guild. Tempat yang sudah dikuasai
        tidak dapat ditimpa oleh kawanan lain.
      </p>
      <div className="a-form">
        <label>
          Monster sasaran
          <select
            value={monster}
            onChange={(event) => setMonster(event.target.value)}
          >
            {monsters.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Wilayah
          <select
            value={region}
            onChange={(event) => {
              const id = event.target.value as AttackRegion;
              setRegion(id);
              setSite(profileFor(id)!.path[0]);
            }}
          >
            {attackProfiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {locationById(profile.id)?.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tempat sasaran
          <select
            value={site}
            onChange={(event) => setSite(event.target.value)}
          >
            {locationById(region)!.sites.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tingkat awal
          <select
            value={tier}
            onChange={(event) => setTier(event.target.value as AttackTier)}
          >
            {Object.entries(attackTiers).map(([id, config]) => (
              <option key={id} value={id}>
                {config.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="a-inline-actions">
        <Button
          disabled={state.busy}
          onClick={() =>
            state.runCommand(["adminAttack", region, site, tier, monster])
          }
        >
          Picu serangan sekarang
        </Button>
        <Button
          variant="secondary"
          disabled={state.busy}
          onClick={state.nextDay}
        >
          Lanjut 1 hari
        </Button>
      </div>
      <hr />
      <label className="a-toggle">
        <input
          type="checkbox"
          checked={system.schedulingEnabled}
          disabled={state.busy}
          onChange={(event) =>
            state.runCommand(["adminSetSchedule", event.target.checked])
          }
        />
        Jalankan event pada tanggal jadwalnya
      </label>
      <p className="a-small">
        Nonaktifkan pemicu jadwal untuk menguji serangan manual secara terpisah.
        Serangan aktif dan pemulihan tetap bergerak saat Next Day.
      </p>
      <div className="a-form">
        <label>
          Level guild pengujian
          <input
            type="number"
            min={1}
            max={10}
            value={level}
            onChange={(event) => setLevel(Number(event.target.value))}
          />
        </label>
        <Button
          variant="secondary"
          disabled={
            state.busy || !Number.isInteger(level) || level < 1 || level > 10
          }
          onClick={() => state.runCommand(["adminSetGuildLevel", level])}
        >
          Terapkan level
        </Button>
      </div>
      <p>
        Level saat ini {guildLevel(system.guildXp)}. Jadwal yang sudah dibuat
        tetap; level baru dipakai saat menyusun musim berikutnya.
      </p>
    </section>
  );
}
