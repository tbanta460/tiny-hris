"use client";
import { useState } from "react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import {
  governmentLocked,
  governmentPhaseLabels,
  COLLAPSE_DAYS,
  COLLAPSE_THRESHOLD,
} from "@/Data/government";
import { Button } from "@/Components/GuildUI";
import { regionalScores, needLabels, needKeys } from "@/Data/world";
export default function GovernmentControls() {
  const state = useGuildData(),
    [memberId, setMemberId] = useState(""),
    [rank, setRank] = useState(2);
  const g = state.government,
    locked = governmentLocked(g),
    scores = regionalScores(state);
  const chosen = memberId || state.members.find((m) => m.status !== "dead")?.id;
  return (
    <section className="g-panel">
      <span className="g-eyebrow">BALANCE & ENDING TESTS</span>
      <h2>Government takeover</h2>
      <p>
        Every regional indicator must stay at {COLLAPSE_THRESHOLD}/100 or below
        for {COLLAPSE_DAYS} consecutive Next Days. A single red need does not
        trigger takeover.
      </p>
      <p>
        <strong>{governmentPhaseLabels[g?.phase ?? "normal"]}</strong> ·
        Critical days {g?.criticalDays ?? 0}/{COLLAPSE_DAYS}
      </p>
      <dl className="assignment-effort">
        {needKeys.map((key) => (
          <div key={key}>
            <dt>{needLabels[key]}</dt>
            <dd>{scores[key]}</dd>
          </div>
        ))}
      </dl>
      <div className="government-test-fields">
        <Button
          disabled={state.busy || locked}
          onClick={() =>
            state.runCommand(["adminGovernmentScenario", "collapse"])
          }
        >
          Create regionwide collapse
        </Button>
        <Button
          variant="secondary"
          disabled={state.busy || locked}
          onClick={() =>
            state.runCommand(["adminGovernmentScenario", "recover"])
          }
        >
          Restore conditions before takeover
        </Button>
      </div>
      <p className="g-section-note">
        The collapse fixture uses real occupations, damaged sites, empty food
        reserves, and accumulated unrest. Advance three days to lock takeover,
        then four more days to reach Game Over. Reset Data starts another test.
      </p>
      <hr />
      <h3>Test Request Board ranks</h3>
      <div className="government-test-fields">
        <label>
          Member
          <select
            value={chosen ?? ""}
            onChange={(e) => setMemberId(e.target.value)}
          >
            {state.members
              .filter((m) => m.status !== "dead")
              .map((m) => (
                <option value={m.id} key={m.id}>
                  {m.name} · rank {m.rank}
                </option>
              ))}
          </select>
        </label>
        <label>
          Certification rank
          <select
            value={rank}
            onChange={(e) => setRank(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {["", "I", "II", "III", "IV", "V"][n]}
              </option>
            ))}
          </select>
        </label>
        <Button
          disabled={state.busy || locked || !chosen}
          onClick={() =>
            chosen && state.runCommand(["adminMemberRank", chosen, rank])
          }
        >
          Apply test rank
        </Button>
      </div>
      <p className="g-section-note">
        Unlocks eligible board offers without increasing combat stats. Actual
        member strength and team composition still determine the result.
      </p>
    </section>
  );
}
