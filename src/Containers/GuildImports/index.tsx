"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import GameSection from "@/Components/GuildUI/GameSection";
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
  return (
    <div className="guild-imports">
      <header className="g-page-heading">
        <h1>Imports & Supplies</h1>
      </header>
      <div className="game-import-layout">
        <GameSection title="Food delivery">
          <div className="game-import-form">
            <label htmlFor="import-region">Destination</label>
            <select
              id="import-region"
              value={region}
              onChange={(event) =>
                setRegion(event.target.value as AttackRegion)
              }
            >
              {attackProfiles.map((item) => (
                <option key={item.id} value={item.id}>
                  {locationById(item.id)!.name}
                </option>
              ))}
            </select>
            <Button
              disabled={state.busy || !state.eventSystem || !!existing}
              onClick={() => state.runCommand(["requestRelief", region])}
            >
              {existing ? "Delivery requested" : "Request delivery"}
            </Button>
          </div>
        </GameSection>
        <GameSection title="Reserves">
          <div className="game-reserve-list">
            {attackProfiles.map((profile) => {
              const place = locationById(profile.id)!;
              const supply = state.eventSystem?.supplies[profile.id];
              return (
                <Link key={profile.id} href={`/world/${profile.id}`}>
                  <span>{place.name}</span>
                  <strong>
                    {supply
                      ? (supply.stock / place.population!).toLocaleString(
                          "en-US",
                          { maximumFractionDigits: 1 },
                        )
                      : "—"}{" "}
                    <small>days</small>
                  </strong>
                </Link>
              );
            })}
          </div>
        </GameSection>
      </div>
      {pending.length > 0 && (
        <GameSection title="Deliveries">
          <div className="game-delivery-list">
            {pending.map((item) => (
              <Link
                key={item.id}
                href={`/requests?status=${item.status}&request=${item.id}`}
              >
                <span>{item.title}</span>
                <small>
                  {item.status === "active"
                    ? "Under escort"
                    : "Awaiting a team"}{" "}
                  →
                </small>
              </Link>
            ))}
          </div>
        </GameSection>
      )}
    </div>
  );
}
