"use client";
import { formatMoney } from "@/Data/currency";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import {
  Drawer,
  Button,
  JobLabel,
  MemberStatus,
  Portrait,
} from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { canDeploy } from "@/Data/guildPrototype";
import {
  dungeonCost,
  dungeonJourney,
  previewDungeon,
  recommendDungeonTeam,
} from "@/Data/dungeon";
import { riskLabels, stanceLabels } from "@/Data/mission";
import { assignmentOptions } from "@/Data/tactics";
import MissionTactics from "@/Components/MemberSkills/MissionTactics";
import type { MissionStance, MissionOptions } from "@/Types/mission";

const descriptions: Record<MissionStance, string> = {
  safe: "Withdraw before combat if the threat is too great or member condition deteriorates.",
  balanced: "Accept moderate risk; withdraw when survival becomes difficult.",
  determined:
    "Accept greater exposure to defeat the boss. Injury and death risks increase.",
};
export default function DungeonDispatch({
  floor,
  onClose,
}: {
  floor: number;
  onClose: () => void;
}) {
  const state = useGuildData();
  const [selected, setSelected] = useState<string[]>([]);
  const [stance, setStance] = useState<MissionStance>("safe");
  const [draft, setDraft] = useState<MissionOptions>({ tactics: "balanced" });
  const options = assignmentOptions(
    state.members.filter((m) => selected.includes(m.id)),
    draft,
  );
  const members = state.members.filter((member) =>
    selected.includes(member.id),
  );
  const preview = members.length
    ? previewDungeon(members, state.equipment, floor, stance, options)
    : [];
  const journey = dungeonJourney(state);
  const cost = dungeonCost(floor);
  const active = state.dungeon?.runs.some((run) => run.phase !== "completed");
  return (
    <Drawer
      wide
      title={`Floor expedition ${floor}`}
      eyebrow="SILVERDEEP RIFT"
      onClose={onClose}
    >
      <div className="dungeon-dispatch-facts">
        <span>
          {" "}
          Estimate{" "}
          <strong>
            {journey
              ? journey.roundTripDays +
                Math.max(1, preview[0]?.assessment.workDays ?? 1) +
                Math.max(1, preview[1]?.assessment.workDays ?? 1)
              : "—"}{" "}
            days
          </strong>
        </span>
        <span>
          {" "}
          Preparation <strong>{formatMoney(cost)}</strong>
        </span>
        <span>
          {" "}
          Team <strong>1–4 members</strong>
        </span>
      </div>
      <div className="dungeon-team-heading">
        <h3>Assemble team</h3>
        <Button
          variant="secondary"
          disabled={state.busy}
          onClick={() =>
            setSelected(
              recommendDungeonTeam(
                state.members,
                state.equipment,
                floor,
                stance,
              ),
            )
          }
        >
          {" "}
          Use recommended team{" "}
        </Button>
      </div>
      <div className="dungeon-roster">
        {state.members
          .filter((member) => member.status !== "dead")
          .map((member) => {
            const checked = selected.includes(member.id);
            const eligible = canDeploy(member);
            return (
              <button
                type="button"
                key={member.id}
                aria-pressed={checked}
                disabled={
                  !eligible || (!checked && selected.length >= 4) || state.busy
                }
                className={`dungeon-member ${checked ? "is-selected" : ""}`}
                onClick={() =>
                  setSelected(
                    checked
                      ? selected.filter((id) => id !== member.id)
                      : [...selected, member.id],
                  )
                }
              >
                <Portrait member={member} size="small" />
                <span>
                  <strong>{member.name}</strong>
                  <JobLabel member={member} />
                  <small>
                    {" "}
                    Health {member.health}% · Stamina {100 - member.fatigue}%
                  </small>
                  {!eligible ? <MemberStatus member={member} /> : null}
                </span>
                <span className="dungeon-check">
                  {checked ? <Check size={15} /> : null}
                </span>
              </button>
            );
          })}
      </div>
      <MissionTactics
        members={members}
        options={options}
        onChange={setDraft}
        disabled={state.busy}
      />
      <label className="dungeon-stance-label" htmlFor="dungeon-stance">
        {" "}
        Mission priority{" "}
      </label>
      <select
        id="dungeon-stance"
        value={stance}
        onChange={(event) => setStance(event.target.value as MissionStance)}
      >
        {Object.entries(stanceLabels).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <p className="dungeon-muted">{descriptions[stance]}</p>
      {preview.length ? (
        <section className="dungeon-preview" aria-label="Expedition preview">
          <h3>Estimated team journey</h3>
          {preview.map(({ stage, assessment }) => (
            <article
              key={stage}
              className={assessment.likelySuccess ? "is-possible" : "is-risky"}
            >
              <strong>
                {stage === "boss" ? "Facing the boss" : "Facing inhabitants"}
              </strong>
              <p>{assessment.reason}</p>
              <small>
                {" "}
                Injury: {riskLabels[assessment.injuryRisk]} · Death:{" "}
                {riskLabels[assessment.deathRisk]}
              </small>
            </article>
          ))}
          <details className="c-fold">
            <summary>Member impact</summary>
            {members.map((member) => {
              const losses = preview.map((entry) =>
                entry.assessment.risks.find(
                  (risk) => risk.memberId === member.id,
                ),
              );
              return (
                <p key={member.id}>
                  <strong>{member.name}</strong> · Health −{" "}
                  {Math.min(
                    member.health,
                    losses.reduce(
                      (sum, risk) => sum + (risk?.healthLoss ?? 0),
                      0,
                    ),
                  )}
                  % · Stamina −
                  {preview.filter(
                    (entry) =>
                      !entry.assessment.reason.startsWith(
                        "The team withdraws before combat",
                      ),
                  ).length * 6}
                  % · Mood −
                  {preview.filter(
                    (entry) =>
                      !entry.assessment.reason.startsWith(
                        "The team withdraws before combat",
                      ),
                  ).length * 2}{" "}
                  % during combat.{" "}
                </p>
              );
            })}
          </details>
          {preview.some((entry) => entry.assessment.deathRisk !== "none") ? (
            <p className="mission-lethal">
              {" "}
              Members may die. Death is permanent.{" "}
            </p>
          ) : null}
        </section>
      ) : (
        <p className="dungeon-muted">
          {" "}
          Select members to preview the outcome and risks.{" "}
        </p>
      )}
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={onClose}>
          {" "}
          Back{" "}
        </Button>
        <Button
          disabled={
            state.busy ||
            !members.length ||
            members.some((member) => !canDeploy(member)) ||
            state.gold < cost ||
            !journey ||
            active
          }
          onClick={async () => {
            if (await state.enterDungeon(floor, selected, stance, options))
              onClose();
          }}
        >
          {" "}
          Depart · {formatMoney(cost)} <ArrowRight size={15} />
        </Button>
      </div>
    </Drawer>
  );
}
