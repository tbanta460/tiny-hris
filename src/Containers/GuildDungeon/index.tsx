"use client";
import { formatMoney } from "@/Data/currency";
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
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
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
  const state = useGuildData();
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
      <Link href="/dashboard#region-map" className="guild-back-link">
        <ArrowLeft size={14} /> World Map{" "}
      </Link>
      <header className="dungeon-heading">
        <div>
          <span className="dungeon-eyebrow">DUNGEON · VALENWOOD</span>
          <h1>Silverdeep Rift</h1>
          <p>
            {" "}
            Ten floors. Ten guardians. Assemble a team to explore the
            depths.{" "}
          </p>
        </div>
        <span className="dungeon-progress">
          <Gem size={17} />
          <strong>
            {cleared}
            <small>/10 floors cleared</small>
          </strong>
        </span>
      </header>
      {!known ? (
        <section className="g-panel">
          <h2>Route locked</h2>
          <p>Discover Silverdeep before sending an expedition.</p>
        </section>
      ) : (
        <>
          {active ? (
            <RunStatus run={active} members={state.members} day={state.day} />
          ) : null}
          <div className="dungeon-layout">
            <nav className="dungeon-floors" aria-label="Silverdeep floor">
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
                      <strong>Floor {entry.number}</strong>
                      <small>
                        {locked
                          ? `Defeat the boss on floor ${entry.number - 1}`
                          : defeated
                            ? "Cleared · Replay available"
                            : "Unlocked · Not cleared"}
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
                  <span className="dungeon-eyebrow">FLOOR {selected}</span>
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
                    ? "Cleared"
                    : "Not cleared"}
                </Badge>
              </header>
              <p className="dungeon-floor-description">{floor.description}</p>
              <div className="dungeon-encounters">
                <MonsterDossier
                  monster={floor.inhabitants}
                  count={floor.count}
                />
                {floor.residents?.map((monster) => (
                  <MonsterDossier
                    key={monster.id}
                    monster={monster}
                    count={floor.count}
                  />
                ))}
                <MonsterDossier monster={floor.boss} count={1} boss />
              </div>
              <section className="dungeon-rewards">
                <h3>
                  <Gem size={16} /> Exploration results{" "}
                </h3>
                <p>
                  Choose a goal and exploration limit when preparing the team.
                  Collected equipment can be brought home without defeating the
                  boss.
                </p>
                <details className="c-fold">
                  <summary>Rewards and rarity</summary>
                  <p>
                    Search for Loot offers more equipment rolls. Train Members
                    increases member EXP from successful exploration. Defeat the
                    Boss adds a guaranteed equipment reward of Uncommon quality
                    or better.
                  </p>
                  <p>
                    Equipment may suit any job. Its rarity determines its power;
                    deeper floors improve the chance of finding higher rarity.
                  </p>
                  <div className="dungeon-drop-chances">
                    {Object.entries(chances).map(([rarity, chance]) => (
                      <div key={rarity}>
                        <span>{rarity}</span>
                        <strong>{Number(chance.toFixed(3))}%</strong>
                        <small>Boss reward</small>
                      </div>
                    ))}
                  </div>
                  <p>
                    Exploration rarity:{" "}
                    {Object.entries(ordinaryChances)
                      .map(
                        ([rarity, chance]) =>
                          `${rarity} ${Number(chance.toFixed(3))}%`,
                      )
                      .join(" · ")}
                    .
                  </p>
                  <p>
                    Rewards are allocated to returning expedition members
                    through Equipment. Dungeon exploration awards member EXP
                    only. The existing coin split remains 70% to guild funds and
                    30% to returning members.
                  </p>
                </details>
                {selected === 10 ? (
                  <p className="dungeon-special">
                    {" "}
                    First clear: Heart of Silverdeep Pendant · Legendary.{" "}
                  </p>
                ) : null}
              </section>
              <footer className="dungeon-floor-actions">
                <div>
                  <strong> Choose an expedition goal and duration </strong>
                  <small>
                    {selected < 10
                      ? `Defeat the boss to unlock floor ${selected + 1}.`
                      : "Defeat Silverdeep’s final guardian."}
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
                  <Swords size={15} /> Prepare team ·{" "}
                  {formatMoney(dungeonCost(selected))}
                </Button>
              </footer>
            </section>
          </div>
          {active ? (
            <p className="dungeon-muted">
              {" "}
              Only one team may explore Silverdeep at a time. Wait for its
              return before sending another expedition.{" "}
            </p>
          ) : null}
          {history.length ? (
            <details className="dungeon-history">
              <summary>Previous expeditions</summary>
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
