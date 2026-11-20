"use client";
import { useState } from "react";
import { monsters, monsterTierLabels } from "@/Data/monsters";
import { Button } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import {
  attackProfiles,
  attackTiers,
  guildLevel,
  profileFor,
} from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import type { AttackRegion, AttackTier } from "@/Types/monsterAttack";

export default function AttackControls() {
  const state = useGuildData();
  const [region, setRegion] = useState<AttackRegion>("alderfall");
  const [site, setSite] = useState("west-fields");
  const [tier, setTier] = useState<AttackTier>("low");
  const [level, setLevel] = useState(1);
  const [monster, setMonster] = useState("thorn-wolf");
  const system = state.eventSystem!;
  return (
    <section className="g-panel a-controls">
      <span className="g-eyebrow">TEST CONTROLS</span>
      <h2>Trigger monster attack</h2>
      <p>
        {" "}
        Bypass schedule, cooldown, and guild level requirements. An occupied
        site cannot be overwritten by another group.{" "}
      </p>
      <div className="a-form">
        <label>
          {" "}
          Target monster{" "}
          <select
            value={monster}
            onChange={(event) => setMonster(event.target.value)}
          >
            {monsters.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · Tier {item.tier} {monsterTierLabels[item.tier]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {" "}
          Region{" "}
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
          {" "}
          Target site{" "}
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
          {" "}
          Initial severity{" "}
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
          {" "}
          Trigger attack now{" "}
        </Button>
        <Button
          variant="secondary"
          disabled={state.busy}
          onClick={state.nextDay}
        >
          {" "}
          Advance 1 day{" "}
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
        />{" "}
        Run events on their scheduled dates{" "}
      </label>
      <p className="a-small">
        {" "}
        Disable scheduled triggers to test manual attacks separately. Active
        attacks and recovery still progress on Next Day.{" "}
      </p>
      <div className="a-form">
        <label>
          {" "}
          Test guild level{" "}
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
          {" "}
          Apply level{" "}
        </Button>
      </div>
      <p>
        {" "}
        Current level {guildLevel(system.guildXp)}. Existing schedules are
        retained; the new level applies when the next season is generated.{" "}
      </p>
    </section>
  );
}
