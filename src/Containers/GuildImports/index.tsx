"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { attackProfiles } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import type { AttackRegion } from "@/Types/monsterAttack";

export default function GuildImportsContainer() {
  const state = useGuildData();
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
        <h1>Imports & Supplies</h1>
      </header>
      <section className="g-panel">
        <h2>Request food delivery</h2>
        <label htmlFor="import-region">Delivery destination</label>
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
            {" "}
            Reserves{" "}
            {Math.round(
              (supply.stock / locationById(region)!.population!) * 10,
            ) / 10}{" "}
            days.{" "}
          </p>
        ) : null}
        <p>
          {" "}
          The council provides food. The guild arranges delivery escorts through
          the request board.{" "}
        </p>
        <Button
          disabled={state.busy || !state.eventSystem || !!existing}
          onClick={() => state.runCommand(["requestRelief", region])}
        >
          {existing ? "Delivery already requested" : "Request food imports"}
        </Button>
      </section>
      {pending.length ? (
        <section className="g-panel">
          <h2>Delivery underway</h2>
          <div className="c-case-actions">
            {pending.map((item) => (
              <Link
                key={item.id}
                href={`/requests?status=${item.status}&request=${item.id}`}
              >
                {item.title} ·{" "}
                {item.status === "active" ? "Under escort" : "Awaiting a team"}{" "}
                →
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
