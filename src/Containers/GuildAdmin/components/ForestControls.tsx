"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, Badge } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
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
  const state = useGuildData();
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
      aria-label="Forest fire administration"
    >
      <span className="g-eyebrow">HABITATS & FIRES</span>
      <h2>Forest fire test</h2>
      <p>
        {" "}
        Summer has the highest fire risk. Admin triggers bypass season, dryness,
        and cooldown checks; habitat populations are still tracked.{" "}
      </p>
      <div className="a-form">
        <label>
          {" "}
          Forest zone{" "}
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
          {" "}
          Fire severity{" "}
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
          {" "}
          Trigger fire now{" "}
        </Button>
        <Button
          variant="secondary"
          disabled={state.busy}
          onClick={state.nextDay}
        >
          {" "}
          Advance 1 day{" "}
        </Button>
        <Link
          className="g-button g-button-secondary"
          href={`/world/${current.locationId}`}
        >
          {" "}
          View habitat & requests{" "}
        </Link>
      </div>
      <details className="c-fold">
        <summary>Dry conditions & zone population</summary>
        <p>
          {system.weather === "rain" ? "Rain" : "Dry"} · {system.dryDays} days
          without rain · Dryness {system.zones[zoneId].dryness.toFixed(0)}%
        </p>
        <div className="a-form">
          <label>
            {" "}
            Test dryness (%){" "}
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
            {" "}
            Apply dry conditions{" "}
          </Button>
        </div>
        <ul className="forest-residents">
          {current.residents.map((resident) => (
            <li key={resident.monsterId}>
              <strong>
                {monsterById(resident.monsterId)?.name} ·{" "}
                {system.zones[zoneId].population[resident.monsterId]}{" "}
                remaining{" "}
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
                {" "}
                Fire {fire.intensity.toFixed(0)}% (
                {fire.intensity
                  ? forestTierLabel[forestTier(fire.intensity)]
                  : "Extinguished"}{" "}
                ) · Damage {system.zones[fire.zoneId].damage.toFixed(1)}% ·
                Migration pressure {fire.pressure.toFixed(0)}%
              </p>
              <p>
                {" "}
                Start {calendarLabel(fire.startDay)} ·{" "}
                {fire.forced ? "Admin trigger" : "Season schedule"}
                {fire.migrationId ? " · Migrating group already recorded" : ""}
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
                  {" "}
                  Trigger habitat migration{" "}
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
                  {" "}
                  Extinguish without EXP{" "}
                </Button>
              </div>
            </article>
          ))}
      </div>
      {system.migrations.length ? (
        <details className="c-fold">
          <summary>Migrating groups ({system.migrations.length})</summary>
          <div className="a-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Origin</th>
                  <th>Monster</th>
                  <th>Count</th>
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
                        ? "Moving / at border"
                        : group.status === "attacking"
                          ? "Attacking settlement"
                          : "Handled"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
      <details className="c-fold">
        <summary>This season’s fire schedule ({schedule.length})</summary>
        <p>
          {" "}
          Candidates are stored once. Fires begin only when the date and dry
          conditions match. The event schedule toggle also controls these
          triggers.{" "}
        </p>
        {schedule.length ? (
          <div className="a-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Zone</th>
                  <th>Severity</th>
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
                          scheduled: "Scheduled",
                          active: "Running",
                          done: "Extinguished",
                          skipped: "Skipped",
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
          <p>No fire candidates this season.</p>
        )}
      </details>
    </section>
  );
}
