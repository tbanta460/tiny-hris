"use client";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import {
  Drawer,
  Button,
  JobLabel,
  MemberStatus,
  Portrait,
} from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { canDeploy } from "@/Data/guildPrototype";
import {
  dungeonCost,
  dungeonJourney,
  previewDungeon,
  recommendDungeonTeam,
} from "@/Data/dungeon";
import { riskLabels, stanceLabels } from "@/Data/mission";
import type { MissionStance } from "@/Types/mission";

const descriptions: Record<MissionStance, string> = {
  safe: "Mundur sebelum bertarung jika ancaman terlalu besar atau kondisi anggota memburuk.",
  balanced: "Terima risiko sedang; mundur ketika tim sulit bertahan.",
  determined:
    "Bertahan lebih lama untuk mengalahkan bos. Risiko cedera dan kematian meningkat.",
};
export default function DungeonDispatch({
  floor,
  onClose,
}: {
  floor: number;
  onClose: () => void;
}) {
  const state = useGuildPrototypeStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [stance, setStance] = useState<MissionStance>("safe");
  const members = state.members.filter((member) =>
    selected.includes(member.id),
  );
  const preview = members.length
    ? previewDungeon(members, state.equipment, floor, stance)
    : [];
  const journey = dungeonJourney(state);
  const cost = dungeonCost(floor);
  const active = state.dungeon?.runs.some((run) => run.phase !== "completed");
  return (
    <Drawer
      wide
      title={`Ekspedisi lantai ${floor}`}
      eyebrow="CELAH SILVERDEEP"
      onClose={onClose}
    >
      <div className="dungeon-dispatch-facts">
        <span>
          Estimasi{" "}
          <strong>{journey ? journey.roundTripDays + 2 : "—"} hari</strong>
        </span>
        <span>
          Persiapan <strong>{cost} G</strong>
        </span>
        <span>
          Tim <strong>1–4 anggota</strong>
        </span>
      </div>
      <div className="dungeon-team-heading">
        <h3>Susun tim</h3>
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
          Pilih rekomendasi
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
                    Kesehatan {member.health}% · Stamina {100 - member.fatigue}%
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
      <label className="dungeon-stance-label" htmlFor="dungeon-stance">
        Sikap ekspedisi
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
        <section className="dungeon-preview" aria-label="Perkiraan ekspedisi">
          <h3>Perkiraan perjalanan tim</h3>
          {preview.map(({ stage, assessment }) => (
            <article
              key={stage}
              className={assessment.likelySuccess ? "is-possible" : "is-risky"}
            >
              <strong>
                {stage === "boss" ? "Menghadapi bos" : "Menghadapi penghuni"}
              </strong>
              <p>{assessment.reason}</p>
              <small>
                Cedera: {riskLabels[assessment.injuryRisk]} · Kematian:{" "}
                {riskLabels[assessment.deathRisk]}
              </small>
            </article>
          ))}
          <details className="c-fold">
            <summary>Dampak pada anggota</summary>
            {members.map((member) => {
              const losses = preview.map((entry) =>
                entry.assessment.risks.find(
                  (risk) => risk.memberId === member.id,
                ),
              );
              return (
                <p key={member.id}>
                  <strong>{member.name}</strong> · Kesehatan −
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
                        "Tim mundur sebelum bertarung",
                      ),
                  ).length * 6}
                  % · Mood −
                  {preview.filter(
                    (entry) =>
                      !entry.assessment.reason.startsWith(
                        "Tim mundur sebelum bertarung",
                      ),
                  ).length * 2}
                  % selama pertarungan.
                </p>
              );
            })}
          </details>
          {preview.some((entry) => entry.assessment.deathRisk !== "none") ? (
            <p className="mission-lethal">
              Anggota dapat gugur. Kematian bersifat permanen.
            </p>
          ) : null}
        </section>
      ) : (
        <p className="dungeon-muted">
          Pilih anggota untuk melihat perkiraan hasil dan risiko.
        </p>
      )}
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={onClose}>
          Kembali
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
            if (await state.enterDungeon(floor, selected, stance)) onClose();
          }}
        >
          Berangkat · {cost} G <ArrowRight size={15} />
        </Button>
      </div>
    </Drawer>
  );
}
