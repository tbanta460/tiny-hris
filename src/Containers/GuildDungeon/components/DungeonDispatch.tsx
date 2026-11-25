"use client";
import { useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { formatMoney } from "@/Data/currency";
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
  previewDungeonPlan,
  recommendDungeonTeam,
  dungeonGoalLabels,
  dungeonGoalDescriptions,
  dungeonDailyXp,
  dungeonLootAttempts,
  dungeonLootChance,
  dungeonXpMultiplier,
  validDungeonPlan,
  MAX_DUNGEON_DAYS,
} from "@/Data/dungeon";
import { riskLabels } from "@/Data/mission";
import { assignmentOptions } from "@/Data/tactics";
import MissionTactics from "@/Components/MemberSkills/MissionTactics";
import type { MissionOptions, RiskLevel } from "@/Types/mission";
import type { DungeonGoal, DungeonPlan } from "@/Types/dungeon";

export default function DungeonDispatch({
  floor,
  onClose,
}: {
  floor: number;
  onClose: () => void;
}) {
  const state = useGuildData();
  const [selected, setSelected] = useState<string[]>([]);
  const [goal, setGoal] = useState<DungeonGoal>("boss");
  const [days, setDays] = useState(2);
  const [draft, setDraft] = useState<MissionOptions>({ tactics: "balanced" });
  const plan = useMemo<DungeonPlan>(() => ({ goal, days }), [goal, days]);
  const valid = validDungeonPlan(plan);
  const members = useMemo(
    () => state.members.filter((m) => selected.includes(m.id)),
    [state.members, selected],
  );
  const options = useMemo(
    () => assignmentOptions(members, draft),
    [members, draft],
  );
  const preview = useMemo(
    () =>
      members.length && valid
        ? previewDungeonPlan(members, state.equipment, floor, options, plan)
        : [],
    [members, state.equipment, floor, options, plan, valid],
  );
  const journey = dungeonJourney(state);
  const cost = dungeonCost(floor);
  const spent = preview.reduce((sum, e) => sum + (e.days ?? 1), 0);
  const successfulDays = preview.reduce(
    (sum, e) => sum + (e.assessment.likelySuccess ? (e.days ?? 1) : 0),
    0,
  );
  const bossWon = preview.some(
    (e) => e.stage === "boss" && e.assessment.likelySuccess,
  );
  const ordinaryDays = preview.reduce(
    (sum, entry) =>
      sum +
      (entry.stage === "inhabitants" && entry.assessment.likelySuccess
        ? (entry.days ?? 1)
        : 0),
    0,
  );
  const expectedFinds =
    ordinaryDays * dungeonLootAttempts(goal) * dungeonLootChance(goal) +
    (bossWon ? 1 : 0) +
    (bossWon && floor === 10 && state.dungeon?.clearedFloors["10"] === undefined
      ? 1
      : 0);
  const findEstimate =
    Math.floor(expectedFinds) === Math.ceil(expectedFinds)
      ? String(Math.floor(expectedFinds))
      : `${Math.floor(expectedFinds)}–${Math.ceil(expectedFinds)}`;
  const xp =
    preview.reduce(
      (sum, e) =>
        sum +
        (e.assessment.likelySuccess
          ? Math.round(
              dungeonDailyXp(floor) * (e.days ?? 1) * dungeonXpMultiplier(goal),
            )
          : 0),
      0,
    ) + (bossWon ? dungeonDailyXp(floor) * 2 : 0);
  const riskOrder: RiskLevel[] = ["none", "low", "medium", "high"];
  const peak = (kind: "injuryRisk" | "deathRisk") =>
    riskOrder[
      Math.max(0, ...preview.map((e) => riskOrder.indexOf(e.assessment[kind])))
    ];
  const complete =
    preview.length > 0 &&
    preview.every((e) => e.assessment.likelySuccess) &&
    (goal !== "boss" || bossWon);
  return (
    <Drawer
      wide
      title={`Floor expedition ${floor}`}
      eyebrow="SILVERDEEP RIFT"
      onClose={onClose}
    >
      <section className="dungeon-plan" aria-label="Expedition goal">
        <h3>Expedition goal</h3>
        <div className="dungeon-goals">
          {(Object.entries(dungeonGoalLabels) as [DungeonGoal, string][]).map(
            ([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={goal === id}
                disabled={state.busy}
                onClick={() => {
                  setGoal(id);
                  if (id === "boss") setDays((n) => Math.max(2, n));
                }}
              >
                {label}
              </button>
            ),
          )}
        </div>
        <p className="dungeon-muted">{dungeonGoalDescriptions[goal]}</p>
        <label className="dungeon-days-label" htmlFor="dungeon-days">
          Exploration limit
        </label>
        <div className="dungeon-days">
          <input
            id="dungeon-days"
            type="number"
            min={goal === "boss" ? 2 : 1}
            max={MAX_DUNGEON_DAYS}
            step={1}
            value={days || ""}
            disabled={state.busy}
            onChange={(e) => setDays(Number(e.target.value))}
          />
          <span>days</span>
        </div>
        {!valid ? (
          <p className="mission-lethal">
            Choose {goal === "boss" ? 2 : 1}–{MAX_DUNGEON_DAYS} exploration
            days.
          </p>
        ) : null}
      </section>
      <div className="dungeon-dispatch-facts">
        <span>
          Estimate{" "}
          <strong>
            {journey && valid
              ? journey.roundTripDays + (members.length ? spent : days)
              : "—"}{" "}
            days
          </strong>
        </span>
        <span>
          Preparation <strong>{formatMoney(cost)}</strong>
        </span>
        <span>
          Team <strong>{members.length}/4 members</strong>
        </span>
      </div>
      <div className="dungeon-team-heading">
        <h3>Assemble team</h3>
        <Button
          variant="secondary"
          disabled={state.busy || !valid}
          onClick={() =>
            setSelected(
              recommendDungeonTeam(
                state.members,
                state.equipment,
                floor,
                "balanced",
                draft,
                plan,
              ),
            )
          }
        >
          Use suggested team
        </Button>
      </div>
      <div className="dungeon-roster">
        {state.members
          .filter((m) => m.status !== "dead")
          .map((member) => {
            const checked = selected.includes(member.id),
              eligible = canDeploy(member);
            return (
              <button
                type="button"
                key={member.id}
                aria-label={`Choose ${member.name}`}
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
      <details className="c-fold dungeon-combat-style">
        <summary>Combat style</summary>
        <MissionTactics
          members={members}
          options={options}
          onChange={setDraft}
          disabled={state.busy}
        />
      </details>
      {members.length && valid ? (
        <section className="dungeon-preview" aria-label="Expedition preview">
          <h3>Expedition preview</h3>
          <div className="dungeon-preview-facts">
            <span>
              Member EXP on success <strong>{xp}</strong>
            </span>
            <span>
              Estimated finds <strong>~{findEstimate} items</strong>
            </span>
            <span>
              Injury <strong>{riskLabels[peak("injuryRisk")]}</strong>
            </span>
            <span>
              Death <strong>{riskLabels[peak("deathRisk")]}</strong>
            </span>
          </div>
          <p className={complete ? "" : "mission-lethal"}>
            {!preview.length
              ? "No complete encounter fits within this exploration limit."
              : !preview.at(-1)!.assessment.likelySuccess
                ? preview.at(-1)!.assessment.reason
                : goal === "boss" && !bossWon
                  ? "The team cannot reach the guardian within this exploration limit."
                  : bossWon
                    ? "The team is expected to defeat the guardian and return."
                    : `The team is expected to complete ${successfulDays} exploration days.`}
          </p>
          <details className="c-fold">
            <summary>Member impact</summary>
            {members.map((member) => (
              <p key={member.id}>
                <strong>{member.name}</strong> · Health −
                {Math.min(
                  member.health,
                  preview.reduce(
                    (sum, e) =>
                      sum +
                      (e.assessment.risks.find((r) => r.memberId === member.id)
                        ?.healthLoss ?? 0),
                    0,
                  ),
                )}
                %
              </p>
            ))}
          </details>
          {peak("deathRisk") !== "none" ? (
            <p className="mission-lethal">
              Members may die. Death is permanent.
            </p>
          ) : null}
        </section>
      ) : (
        <p className="dungeon-muted">
          Select members to preview the outcome and risks.
        </p>
      )}
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={onClose}>
          Back
        </Button>
        <Button
          disabled={
            state.busy ||
            !valid ||
            !members.length ||
            members.some((m) => !canDeploy(m)) ||
            state.gold < cost ||
            !journey ||
            state.dungeon?.runs.some((r) => r.phase !== "completed")
          }
          onClick={async () => {
            if (
              await state.enterDungeon(
                floor,
                selected,
                "balanced",
                options,
                plan,
              )
            )
              onClose();
          }}
        >
          Depart · {formatMoney(cost)} <ArrowRight size={15} />
        </Button>
      </div>
    </Drawer>
  );
}
