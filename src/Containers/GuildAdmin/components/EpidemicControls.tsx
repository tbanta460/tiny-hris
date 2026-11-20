"use client";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { attackProfiles, attackTiers } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import { calendarLabel } from "@/Data/calendar";
import { waterIntake, epidemicLabel } from "@/Data/epidemic";
import type { AttackRegion, AttackTier } from "@/Types/monsterAttack";

export default function EpidemicControls() {
  const state = useGuildData();
  const [region, setRegion] = useState<AttackRegion>("alderfall");
  const [tier, setTier] = useState<AttackTier>("low");
  const [site, setSite] = useState("west-fields");
  const [monster, setMonster] = useState("thorn-wolf");
  if (!state.epidemics) return null;
  return (
    <section className="g-panel a-controls epidemic-debug">
      <h2>Water outbreak test</h2>
      <p>
        {" "}
        Trigger contamination directly or leave monster remains to test
        prevention. Outbreak schedules use the same event toggle as monster
        attacks.{" "}
      </p>
      <div className="a-form">
        <label>
          {" "}
          Outbreak region{" "}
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
          {" "}
          Outbreak severity{" "}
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
        {" "}
        Trigger outbreak now{" "}
      </Button>
      <hr />
      <div className="a-form">
        <label>
          {" "}
          Remains location{" "}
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
          {" "}
          Remains type{" "}
          <select
            value={monster}
            onChange={(event) => setMonster(event.target.value)}
          >
            <option value="thorn-wolf">Thorn Wolf · corpse</option>
            <option value="stone-boar">Stone Boar · corpse</option>
            <option value="marsh-slime">Marsh Slime · crystal</option>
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
        {" "}
        Add test remains{" "}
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
                {" "}
                Contamination {item.contamination}% · Illness burden{" "}
                {item.illness}% · {item.sources.length} sources{" "}
              </p>
              <Button
                variant="secondary"
                disabled={state.busy}
                onClick={() =>
                  state.runCommand(["adminResolveEpidemic", item.id])
                }
              >
                {" "}
                End outbreak without EXP{" "}
              </Button>
            </li>
          ))}
      </ul>
      <details className="c-fold">
        <summary>Outbreak schedule</summary>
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
          <p>No outbreaks are scheduled this season.</p>
        ) : null}
      </details>
    </section>
  );
}
