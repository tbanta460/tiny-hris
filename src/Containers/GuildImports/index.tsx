"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { attackProfiles } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import type { AttackRegion } from "@/Types/monsterAttack";

export default function GuildImportsContainer() {
  const state = useGuildPrototypeStore();
  const [region, setRegion] = useState<AttackRegion>("alderfall");
  const pending = state.requests.filter(
    (item) =>
      item.eventAction === "relief" && ["open", "active"].includes(item.status),
  );
  const existing = pending.find((item) => item.locationId === region);
  const supply = state.eventSystem?.supplies[region];
  return (
    <div className="guild-imports">
      <header className="g-page-heading">
        <h1>Impor & Pasokan</h1>
      </header>
      <section className="g-panel">
        <h2>Ajukan kiriman pangan</h2>
        <label htmlFor="import-region">Tujuan kiriman</label>
        <select
          id="import-region"
          value={region}
          onChange={(event) => setRegion(event.target.value as AttackRegion)}
        >
          {attackProfiles.map((item) => (
            <option key={item.id} value={item.id}>
              {locationById(item.id)!.name}
            </option>
          ))}
        </select>
        {supply ? (
          <p>
            Cadangan{" "}
            {Math.round(
              (supply.stock / locationById(region)!.population!) * 10,
            ) / 10}{" "}
            hari.
          </p>
        ) : null}
        <p>
          Dewan menyediakan pangan. Guild menyiapkan pengawalan kiriman melalui
          papan permintaan.
        </p>
        <Button
          disabled={state.busy || !state.eventSystem || !!existing}
          onClick={() => state.runCommand(["requestRelief", region])}
        >
          {existing ? "Kiriman sudah diajukan" : "Ajukan impor pangan"}
        </Button>
      </section>
      {pending.length ? (
        <section className="g-panel">
          <h2>Kiriman berjalan</h2>
          <div className="c-case-actions">
            {pending.map((item) => (
              <Link
                key={item.id}
                href={`/requests?status=${item.status}&request=${item.id}`}
              >
                {item.title} ·{" "}
                {item.status === "active" ? "Dalam pengawalan" : "Menunggu tim"}{" "}
                →
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
