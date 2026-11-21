"use client";
import { skillById, equippedSkills } from "@/Data/memberSkills";
import type { Adventurer, GuildEquipment, GuildRequest } from "@/Types/guild";
import type { MissionStance, MissionOptions } from "@/Types/mission";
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
  options,
  onStance,
  onRecommend,
}: {
  request: GuildRequest;
  members: Adventurer[];
  roster: Adventurer[];
  equipment: GuildEquipment[];
  stance: MissionStance;
  options?: MissionOptions;
  onStance: (stance: MissionStance) => void;
  onRecommend: (ids: string[]) => void;
}) {
  const assessment = assessMission(
    members,
    request,
    equipment,
    stance,
    undefined,
    options,
  );
  const suggestions = assessment.recommendations;
  return (
    <section
      className="mission-advice"
      aria-label="Assignment recommendations and risks"
    >
      <h3>Recommended team</h3>
      {requiredLeaderRank(request) > 0 ? (
        <p className="mission-stance-note">
          {" "}
          Minimum leader rank {roman(requiredLeaderRank(request))}.
        </p>
      ) : null}
      {!request.encounter ? (
        <p className="mission-stance-note">
          {" "}
          Prioritizes{" "}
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
        <summary>Recommendation reasons</summary>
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
          onRecommend(
            recommendTeam(roster, request, equipment, stance, options),
          )
        }
      >
        {" "}
        Use suggested team{" "}
      </button>
      <label
        className="mission-stance-label"
        htmlFor={`mission-stance-${request.id}`}
      >
        {" "}
        Mission priority{" "}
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
              <dt>Injury</dt>
              <dd>{riskLabels[assessment.injuryRisk]}</dd>
            </div>
            <div>
              <dt>Death</dt>
              <dd>{riskLabels[assessment.deathRisk]}</dd>
            </div>
            {request.encounter ? (
              <div>
                <dt>Reaches target</dt>
                <dd>
                  {assessment.reachCount}/{members.length} members{" "}
                </dd>
              </div>
            ) : null}
          </dl>
          {assessment.deathRisk !== "none" ? (
            <p className="mission-lethal">
              {" "}
              Members may die. Death is permanent.{" "}
              {!assessment.healerCount ? " The team has no healer." : ""}
            </p>
          ) : null}
          <details className="c-fold">
            <summary>Equipped team skills</summary>
            <ul>
              {members.map((member) => (
                <li key={member.id}>
                  <strong>{member.name}:</strong>{" "}
                  {(
                    assessment.skillUses
                      ?.find((use) => use.memberId === member.id)
                      ?.active.map((id) => skillById(id)!)
                      .filter(Boolean) ?? equippedSkills(member)
                  )
                    .map((s) => s.name)
                    .join(", ") || "Innate abilities only"}
                </li>
              ))}
            </ul>
          </details>
          <details className="c-fold">
            <summary>Individual conditions</summary>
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
                  {risk.canReach ? "Can contribute" : "Cannot reach target"} ·
                  Injury{" "}
                  {risk.healthLoss < 15
                    ? "light"
                    : risk.healthLoss < 40
                      ? "moderate"
                      : "severe"}
                  {risk.critical ? " · Critical risk" : ""}
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="mission-stance-note">
          {" "}
          Select members to preview the outcome and risks.{" "}
        </p>
      )}
    </section>
  );
}
