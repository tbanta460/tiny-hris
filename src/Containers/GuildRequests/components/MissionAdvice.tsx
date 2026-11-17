"use client";
import type { Adventurer, GuildEquipment, GuildRequest } from "@/Types/guild";
import type { MissionStance } from "@/Types/mission";
import {
  assessMission,
  recommendTeam,
  riskLabels,
  stanceDescriptions,
  stanceLabels,
} from "@/Data/mission";
import { ATTRIBUTE_LABELS, taskProfile } from "@/Data/guildPrototype";
import { requiredLeaderRank } from "@/Data/memberProgression";
import { roman } from "@/Data/guildPrototype";
import type { Attribute } from "@/Types/guild";
import "./mission.css";

export default function MissionAdvice({
  request,
  members,
  roster,
  equipment,
  stance,
  onStance,
  onRecommend,
}: {
  request: GuildRequest;
  members: Adventurer[];
  roster: Adventurer[];
  equipment: GuildEquipment[];
  stance: MissionStance;
  onStance: (stance: MissionStance) => void;
  onRecommend: (ids: string[]) => void;
}) {
  const assessment = assessMission(members, request, equipment, stance);
  const suggestions = assessment.recommendations;
  return (
    <section
      className="mission-advice"
      aria-label="Rekomendasi dan risiko penugasan"
    >
      <h3>Rekomendasi tim</h3>
      {requiredLeaderRank(request) > 0 ? (
        <p className="mission-stance-note">
          Pemimpin tim minimal rank {roman(requiredLeaderRank(request))}.
        </p>
      ) : null}
      {!request.encounter ? (
        <p className="mission-stance-note">
          Mengutamakan{" "}
          {Object.keys(taskProfile(request).weights)
            .map((key) => ATTRIBUTE_LABELS[key as Attribute])
            .join(", ")}
          .
        </p>
      ) : null}
      <p className="mission-roles">
        {suggestions.map((item, index) => (
          <span key={`${item.job}-${index}`} title={item.reason}>
            {item.job}
          </span>
        ))}
      </p>
      <details className="c-fold">
        <summary>Alasan rekomendasi</summary>
        <ul>
          {suggestions.map((item, index) => (
            <li key={index}>
              <strong>{item.job}:</strong> {item.reason}
            </li>
          ))}
        </ul>
      </details>
      <button
        type="button"
        className="g-button g-button-secondary"
        onClick={() =>
          onRecommend(recommendTeam(roster, request, equipment, stance))
        }
      >
        Pilih tim yang disarankan
      </button>
      <label
        className="mission-stance-label"
        htmlFor={`mission-stance-${request.id}`}
      >
        Sikap penugasan
      </label>
      <select
        id={`mission-stance-${request.id}`}
        value={stance}
        onChange={(event) => onStance(event.target.value as MissionStance)}
      >
        {Object.entries(stanceLabels).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <p className="mission-stance-note">{stanceDescriptions[stance]}</p>
      {members.length ? (
        <>
          <p
            className={`mission-result ${!assessment.canComplete ? "is-blocked" : ""}`}
          >
            {assessment.reason}
          </p>
          <dl className="mission-risk-values">
            <div>
              <dt>Cedera</dt>
              <dd>{riskLabels[assessment.injuryRisk]}</dd>
            </div>
            <div>
              <dt>Kematian</dt>
              <dd>{riskLabels[assessment.deathRisk]}</dd>
            </div>
            {request.encounter ? (
              <div>
                <dt>Menjangkau target</dt>
                <dd>
                  {assessment.reachCount}/{members.length} anggota
                </dd>
              </div>
            ) : null}
          </dl>
          {assessment.deathRisk !== "none" ? (
            <p className="mission-lethal">
              Anggota dapat gugur. Kematian bersifat permanen.
              {!assessment.healerCount ? " Tim belum memiliki penyembuh." : ""}
            </p>
          ) : null}
          <details className="c-fold">
            <summary>Kondisi tiap anggota</summary>
            <ul>
              {assessment.risks.map((risk) => (
                <li key={risk.memberId}>
                  <strong>
                    {
                      members.find((member) => member.id === risk.memberId)
                        ?.name
                    }
                    :
                  </strong>{" "}
                  {risk.canReach
                    ? "Dapat berkontribusi"
                    : "Tidak menjangkau target"}{" "}
                  · Cedera{" "}
                  {risk.healthLoss < 15
                    ? "ringan"
                    : risk.healthLoss < 40
                      ? "sedang"
                      : "berat"}
                  {risk.critical ? " · Risiko kritis" : ""}
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="mission-stance-note">
          Pilih anggota untuk melihat perkiraan hasil dan risiko.
        </p>
      )}
    </section>
  );
}
