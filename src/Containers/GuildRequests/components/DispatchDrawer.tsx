"use client";
import {
  monsterSkillCategory,
  monsterSkillDescription,
} from "@/Data/monsterSkillEffects";
import { useCallback, useState } from "react";
import {
  requestInstitution,
  RELATION_SUCCESS,
  RELATION_FAILURE,
} from "@/Data/institutions";
import { requiredLeaderRank, teamCertified } from "@/Data/memberProgression";
import { equipmentTemplates } from "@/Data/equipment";
import { memberStamina } from "@/Data/memberCondition";
import type { MissionStance, MissionOptions } from "@/Types/mission";
import MissionAdvice from "./MissionAdvice";
import { assignmentOptions } from "@/Data/tactics";
import MissionTactics from "@/Components/MemberSkills/MissionTactics";
import { missionTiming } from "@/Data/missionTiming";
import { Clock3, MapPin, ArrowRight, Info } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { priorityLabel, requestPriority } from "@/Data/community";
import { isChapterReady } from "@/Data/story";
import {
  monsterById,
  encounterSkillProfile,
  battleLabels,
  monsterTierLabels,
} from "@/Data/monsters";
import { canDeploy, formatMoney, KIND_LABELS } from "@/Data/guildPrototype";
import {
  Badge,
  Button,
  Drawer,
  Money,
  JobLabel,
  MemberStatus,
  Portrait,
} from "@/Components/GuildUI";

import { useRequestDetailQuery } from "@/Stores/api/requests/useRequestDetailQuery";
import { useMembersListQuery } from "@/Stores/api/members/useMembersListQuery";
import { useResourceQuery } from "@/Stores/api/guild/useResourceQuery";

export default function DispatchDrawer({
  requestId,
  onClose,
}: {
  requestId: string;
  onClose: () => void;
}) {
  const context = useGuildData();
  const detail = useRequestDetailQuery(context.account.id, requestId);
  const knownRequest = (detail.data?.data.requests ?? context.requests).find(
    (entry) => entry.id === requestId,
  );
  const needsTeam = !knownRequest || knownRequest.status === "open";
  // Mounted only when a request is opened; these keys share the board's existing cache.
  const roster = useMembersListQuery(context.account.id, needsTeam);
  const equipment = useResourceQuery(
    context.account.id,
    "equipment",
    {},
    needsTeam,
  );
  const active = useResourceQuery(
    context.account.id,
    "expeditions",
    {},
    knownRequest?.status === "active",
  );
  const institutions = useResourceQuery(
    context.account.id,
    "institutions",
    {},
    !!knownRequest?.institutionId,
  );
  const state = {
    ...context,
    requests: detail.data?.data.requests ?? context.requests,
    members:
      roster.data?.pages.flatMap((page) => page.data.members ?? []) ??
      context.members,
    equipment: equipment.data?.data.equipment ?? context.equipment,
    expeditions: active.data?.data.expeditions ?? context.expeditions,
    institutions: institutions.data?.data.institutions ?? context.institutions,
  };
  const [selected, setSelected] = useState<string[]>([]);
  const [stance, setStance] = useState<MissionStance>("safe");
  const [draft, setDraft] = useState<MissionOptions>({ tactics: "balanced" });
  const close = useCallback(() => onClose(), [onClose]);
  const request = state.requests.find((entry) => entry.id === requestId);
  const loadError =
    detail.error ??
    (needsTeam ? (roster.error ?? equipment.error) : null) ??
    (knownRequest?.status === "active" ? active.error : null) ??
    (knownRequest?.institutionId ? institutions.error : null);
  if (loadError)
    return (
      <Drawer title="Request unavailable" onClose={close}>
        <p role="alert">{loadError.message}</p>
      </Drawer>
    );
  if (
    detail.isPending ||
    (needsTeam && (roster.isPending || equipment.isPending)) ||
    (knownRequest?.status === "active" && active.isPending) ||
    (knownRequest?.institutionId && institutions.isPending)
  )
    return (
      <Drawer title="Opening request…" onClose={close}>
        <p role="status">Loading the letter and team requirements.</p>
      </Drawer>
    );
  if (!request) return null;
  const priority = requestPriority(request, state);
  const institution = requestInstitution(state, request);
  const monster = request.encounter && monsterById(request.encounter.monsterId);
  const storyReady =
    request.kind !== "story" || isChapterReady(state, request.id);
  const members = state.members.filter((member) =>
    selected.includes(member.id),
  );
  const options = assignmentOptions(
    state.members.filter((m) => selected.includes(m.id)),
    draft,
  );
  const timing = missionTiming(
    members,
    request,
    state.equipment,
    stance,
    options,
    Object.keys(state.world.discovered),
  );
  const duration = members.length ? timing.durationDays : request.duration;
  const matchup =
    monster && members.length
      ? encounterSkillProfile(monster, request.encounter!.count, members)
      : null;
  const expedition = state.expeditions.find(
    (entry) => entry.requestId === requestId && entry.status === "active",
  );
  return (
    <Drawer
      wide
      title={request.title}
      eyebrow={`${KIND_LABELS[request.kind].toUpperCase()}${requiredLeaderRank(request) ? ` · RANK ${request.rank}` : " · REGIONAL ASSISTANCE"}`}
      onClose={close}
    >
      <div
        style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}
      >
        <Badge tone="gold">
          <MapPin size={10} />
          {request.location}
        </Badge>
        <Badge>
          <Clock3 size={10} /> Estimate {duration}{" "}
          {duration === 1 ? "day" : "days"}{" "}
        </Badge>
        {priority ? (
          <Badge
            tone={priority === 3 ? "rust" : priority === 2 ? "gold" : "neutral"}
          >
            {priorityLabel[priority]}
          </Badge>
        ) : null}
        <Badge tone={request.kind === "story" ? "green" : "neutral"}>
          {request.kind === "story"
            ? "Always available"
            : request.deadline
              ? `Accept by day ${request.deadline}`
              : "No acceptance deadline"}
        </Badge>
      </div>
      <p className="g-body-copy">{request.description}</p>
      {institution ? (
        <p className="relation-quest-note">
          {institution.name} · Relationship +{RELATION_SUCCESS} on success,{" "}
          {RELATION_FAILURE} on failure.{" "}
        </p>
      ) : null}
      <details className="c-fold">
        <summary>Full letter</summary>
        <p className="g-body-copy">{request.briefing}</p>
      </details>
      {monster ? (
        <div className="w-matchup">
          <h3>
            {monster.name} ×{request.encounter!.count}
          </h3>
          <Badge tone={monster.tier >= 4 ? "rust" : "gold"}>
            Tier {monster.tier} · {monsterTierLabels[monster.tier]}
          </Badge>
          <p>{monster.weakness}</p>
          <details className="c-fold">
            <summary>Enemy stats and abilities</summary>
            <dl className="w-battle-stats">
              {Object.entries(battleLabels).map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>
                    {
                      (matchup?.stats ?? monster.stats)[
                        key as keyof typeof battleLabels
                      ]
                    }
                  </dd>
                </div>
              ))}
            </dl>
            <ul className="w-matchup-skills">
              {monster.skills.map((skill) => (
                <li key={skill.id}>
                  <strong>{skill.name}:</strong> {monsterSkillCategory(skill)} ·{" "}
                  {monsterSkillDescription(skill)}
                </li>
              ))}
            </ul>
            {(timing.assessment.combat?.notes ?? matchup?.notes)
              ?.filter((note) => note.countered)
              .map((note) => (
                <p key={note.skillId}>{note.text}</p>
              ))}
          </details>
        </div>
      ) : null}
      <div className="g-detail-info">
        <div>
          <span>Issuer</span>
          <strong>{request.issuer}</strong>
        </div>
        <div>
          <span>Assignment reward</span>
          <strong>
            <Money amount={formatMoney(request.reward)} />
          </strong>
        </div>
      </div>
      <p className="g-section-note member-reward-note">
        {" "}
        30% of the reward is shared among returning members; the remainder
        enters guild funds.{" "}
      </p>
      {request.equipmentRewards?.length ? (
        <p className="member-reward-note">
          {" "}
          Equipment rewards:{" "}
          {request.equipmentRewards
            .map(
              (entry) =>
                equipmentTemplates[entry.templateId]?.name ?? entry.templateId,
            )
            .join(", ")}
          .
        </p>
      ) : null}
      {request.status === "open" && !storyReady ? (
        <div className="g-callout">
          <Info size={18} />
          {state.storyStarted[request.id] === undefined ? (
            <Button
              disabled={state.busy}
              onClick={() => state.startChapter(request.id)}
            >
              {" "}
              Start Book{" "}
            </Button>
          ) : (
            <p>
              {" "}
              This book has started. Advance the day to receive the first
              report.{" "}
            </p>
          )}
        </div>
      ) : request.status === "open" ? (
        <>
          <MissionTactics
            members={members}
            options={options}
            onChange={setDraft}
            disabled={state.busy}
            request={request}
          />
          <MissionAdvice
            request={request}
            members={members}
            roster={state.members}
            equipment={state.equipment}
            stance={stance}
            options={options}
            recommendationOptions={draft}
            onStance={setStance}
            onRecommend={setSelected}
          />
          <h3 className="g-section-label">
            {" "}
            ASSEMBLE TEAM · SELECT {request.partySize}–4 MEMBERS{" "}
          </h3>
          <p className="g-section-note" style={{ marginBottom: 13 }}>
            {" "}
            {request.encounter
              ? "Consider combat stats, skills, and member condition."
              : "Choose members suited to the work."}
          </p>
          {state.members.map((member) => {
            const available = canDeploy(member);
            return (
              <label
                className={`g-party-option ${available ? "" : "is-disabled"}`}
                key={member.id}
              >
                <Portrait member={member} />
                <div>
                  <strong>{member.name}</strong>
                  <JobLabel member={member} />
                </div>
                <div style={{ textAlign: "right" }}>
                  {available ? (
                    <>
                      <span className="g-section-note">
                        Mood {member.mood}%
                      </span>
                      <br />
                      <span className="g-section-note">
                        Stamina {memberStamina(member)}%
                      </span>
                    </>
                  ) : (
                    <>
                      <MemberStatus member={member} />
                      {member.status === "ready" &&
                      memberStamina(member) < 20 ? (
                        <small className="g-section-note">
                          Rest needed · minimum 20 stamina
                        </small>
                      ) : null}
                    </>
                  )}
                </div>
                <input
                  type="checkbox"
                  aria-label={`Choose ${member.name}`}
                  checked={selected.includes(member.id)}
                  disabled={
                    !available ||
                    (selected.length >= 4 && !selected.includes(member.id))
                  }
                  onChange={(event) =>
                    setSelected((current) =>
                      event.target.checked
                        ? [...current, member.id]
                        : current.filter((id) => id !== member.id),
                    )
                  }
                />
              </label>
            );
          })}
          {roster.hasNextPage ? (
            <Button
              variant="secondary"
              disabled={roster.isFetchingNextPage}
              onClick={() => void roster.fetchNextPage()}
            >
              Load more members
            </Button>
          ) : null}
          <div className="g-invoice">
            <span>Guild funds</span>
            <Money amount={formatMoney(state.gold)} />
            <span>Expedition preparation cost</span>
            <strong>−{formatMoney(request.cost)}</strong>
            <span>Estimated return</span>
            <strong>Day {state.day + duration}</strong>
          </div>
          <div className="g-drawer-actions">
            <Button variant="secondary" onClick={close}>
              {" "}
              Decide later{" "}
            </Button>
            <Button
              disabled={
                state.busy ||
                selected.length < request.partySize ||
                !members.every(canDeploy) ||
                !teamCertified(members, request) ||
                state.gold < request.cost
              }
              onClick={async () => {
                if (await state.dispatch(request.id, selected, stance, options))
                  close();
              }}
            >
              {" "}
              Dispatch {selected.length || ""} adventurers{" "}
              <ArrowRight size={15} />
            </Button>
          </div>
        </>
      ) : (
        <div className="g-callout">
          <Info size={18} />
          <p>
            {expedition
              ? expedition.outcome === "success"
                ? `The objective is complete. The team is returning and will arrive on day ${expedition.returnDay}.`
                : expedition.outcome === "cancelled"
                  ? `The assignment is closed. The team returns on day ${expedition.returnDay}.`
                  : `A team is handling this request and is expected back on day ${expedition.returnDay}. Advance the day to follow its progress.`
              : request.status === "completed"
                ? "This request is complete. Its report is available in the Report Ledger."
                : "The issuer has closed this request."}
          </p>
        </div>
      )}
    </Drawer>
  );
}
