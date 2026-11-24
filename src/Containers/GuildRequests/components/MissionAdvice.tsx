"use client";
import {
  assignmentBenefits,
  assignmentFatigue,
  assignmentTrust,
  assignmentRankXp,
  assignmentMoodGain,
} from "@/Data/questBalance";
import { missionMoodLoss } from "@/Data/memberCondition";
import { missionTiming } from "@/Data/missionTiming";
import { skillById, equippedSkills } from "@/Data/memberSkills";
import type { Adventurer, GuildEquipment, GuildRequest } from "@/Types/guild";
import type { MissionStance, MissionOptions } from "@/Types/mission";
import {
  missionSkillRequirement,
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

function individualConditionText(
  member: Adventurer,
  request: GuildRequest,
  healthLoss: number,
  critical: boolean,
  effort: number,
) {
  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  const trust =
    clamp(member.trust + assignmentTrust(member, request, true)) - member.trust;
  const mood =
    clamp(
      Math.max(
        0,
        member.mood -
          missionMoodLoss(healthLoss, critical, false, member.fatigue),
      ) + assignmentMoodGain(member, request),
    ) - member.mood;
  const signed = (value: number) => `${value > 0 ? "+" : ""}${value}`;
  return `Health −${healthLoss} · stamina −${effort} · certification +${assignmentRankXp(member, request)} · mood ${signed(mood)} · trust ${signed(trust)} on success`;
}

export default function MissionAdvice({
  request,
  members,
  roster,
  equipment,
  stance,
  options,
  recommendationOptions,
  onStance,
  onRecommend,
}: {
  request: GuildRequest;
  members: Adventurer[];
  roster: Adventurer[];
  equipment: GuildEquipment[];
  stance: MissionStance;
  options?: MissionOptions;
  recommendationOptions?: MissionOptions;
  onStance: (stance: MissionStance) => void;
  onRecommend: (ids: string[]) => void;
}) {
  const timing = missionTiming(members, request, equipment, stance, options);
  const assessment = timing.assessment;
  const combat = !!request.encounter;
  const exposure =
    !!request.epidemicAction || request.forestAction === "suppress";
  const hazardous = combat || exposure;
  const priorityMatters = combat || request.forestAction === "suppress";
  const requirement = missionSkillRequirement([], request);
  const effort = assignmentFatigue(
    request,
    timing.durationDays,
    timing.workDays,
  );
  const benefits = assignmentBenefits(request);
  return (
    <section className="mission-advice" aria-label="Team assessment">
      <h3>Team assessment</h3>
      {members.length ? (
        <p className="mission-stance-note">
          Selected: {members.length}{" "}
          {members.length === 1 ? "member" : "members"}.
        </p>
      ) : null}
      {request.balanceVersion === 1 ? (
        <dl className="assignment-effort">
          <div>
            <dt>Stamina used</dt>
            <dd>{effort}</dd>
          </div>
          <div>
            <dt>Member EXP on success</dt>
            <dd>+{benefits.levelXp}</dd>
          </div>
          <div>
            <dt>Guild EXP</dt>
            <dd>+{benefits.guildXp}</dd>
          </div>
        </dl>
      ) : null}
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
      {!hazardous && !assessment.recommendations.length ? (
        <p className="mission-stance-note">Any job can take this request.</p>
      ) : null}
      {!members.length && requirement ? (
        <p className="mission-stance-note">{requirement}</p>
      ) : null}
      {combat && assessment.recommendations.length ? (
        <details className="c-fold">
          <summary>Encounter tips</summary>
          <ul>
            {assessment.recommendations.map((item, index) => (
              <li key={index}>
                <strong>{item.job}:</strong> {item.reason}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <button
        type="button"
        className="g-button g-button-secondary"
        onClick={() =>
          onRecommend(
            recommendTeam(
              roster,
              request,
              equipment,
              stance,
              recommendationOptions ?? options,
            ),
          )
        }
      >
        {" "}
        Use suggested team{" "}
      </button>
      {priorityMatters ? (
        <>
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
          <p className="mission-stance-note">
            {combat
              ? stanceDescriptions[stance]
              : {
                  safe: "Limit exposure to heat and smoke.",
                  balanced: "Balance fire containment and member safety.",
                  determined: "Accept greater exposure to contain the fire.",
                }[stance]}
          </p>
        </>
      ) : null}
      {members.length ? (
        <>
          <p
            className={`mission-result ${!assessment.canComplete || !assessment.likelySuccess ? "is-blocked" : ""}`}
          >
            {assessment.reason}
          </p>
          {hazardous ? (
            <dl className="mission-risk-values">
              <div>
                <dt>Injury</dt>
                <dd>{riskLabels[assessment.injuryRisk]}</dd>
              </div>
              {combat || assessment.deathRisk !== "none" ? (
                <div>
                  <dt>Death</dt>
                  <dd>{riskLabels[assessment.deathRisk]}</dd>
                </div>
              ) : null}
              {combat ? (
                <div>
                  <dt>Reaches target</dt>
                  <dd>
                    {assessment.reachCount}/{members.length} members{" "}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          {assessment.deathRisk !== "none" ? (
            <p className="mission-lethal">
              {" "}
              Members may die. Death is permanent.{" "}
              {!assessment.healerCount ? " The team has no healer." : ""}
            </p>
          ) : null}
          {combat ? (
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
          ) : null}
          <details className="c-fold">
            <summary>Individual conditions</summary>
            <p className="mission-stance-note">
              {hazardous
                ? "Mood estimates include injury and exhaustion."
                : "Estimates assume the request is completed successfully."}
              {combat
                ? " Fallen teammates can lower mood further, even on success."
                : ""}
            </p>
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
                  {request.balanceVersion === 1
                    ? individualConditionText(
                        members.find((m) => m.id === risk.memberId)!,
                        request,
                        risk.healthLoss,
                        risk.critical,
                        effort,
                      )
                    : null}
                  {request.balanceVersion === 1 && hazardous ? " · " : null}
                  {combat ? (
                    <>
                      {risk.canReach ? "Can contribute" : "Cannot reach target"}{" "}
                      ·{" "}
                    </>
                  ) : null}
                  {hazardous ? (
                    <>
                      Injury{" "}
                      {
                        riskLabels[
                          risk.healthLoss === 0
                            ? "none"
                            : risk.healthLoss < 15
                              ? "low"
                              : risk.healthLoss < 40
                                ? "medium"
                                : "high"
                        ]
                      }
                    </>
                  ) : null}
                  {risk.critical ? " · Critical risk" : ""}
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="mission-stance-note">
          {" "}
          {hazardous
            ? "Select members to preview the outcome and risks."
            : "Select members to check their suitability."}
        </p>
      )}
    </section>
  );
}
