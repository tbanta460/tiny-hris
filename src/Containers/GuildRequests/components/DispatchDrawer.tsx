"use client";
import { useCallback, useState } from "react";
import {
  requestInstitution,
  RELATION_SUCCESS,
  RELATION_FAILURE,
} from "@/Data/institutions";
import { requiredLeaderRank, teamCertified } from "@/Data/memberProgression";
import { equipmentTemplates } from "@/Data/equipment";
import { memberStamina } from "@/Data/memberCondition";
import type { MissionStance } from "@/Types/mission";
import MissionAdvice from "./MissionAdvice";
import { Clock3, MapPin, ArrowRight, Info } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { priorityLabel, requestPriority } from "@/Data/community";
import { isChapterReady } from "@/Data/story";
import {
  monsterById,
  encounterSkillProfile,
  battleLabels,
} from "@/Data/monsters";
import { canDeploy, formatGold, KIND_LABELS } from "@/Data/guildPrototype";
import {
  Badge,
  Button,
  Drawer,
  Gold,
  JobLabel,
  MemberStatus,
  Portrait,
} from "@/Components/GuildUI";

import { useRequestDetailQuery } from "@/Stores/api/requests/useRequestDetailQuery";

export default function DispatchDrawer({
  requestId,
  onClose,
}: {
  requestId: string;
  onClose: () => void;
}) {
  const context = useGuildData();
  const detail = useRequestDetailQuery(context.account.id, requestId);
  const state = {
    ...context,
    requests: detail.data?.data.requests ?? context.requests,
  };
  const [selected, setSelected] = useState<string[]>([]);
  const [stance, setStance] = useState<MissionStance>("safe");
  const close = useCallback(() => onClose(), [onClose]);
  const request = state.requests.find((entry) => entry.id === requestId);
  if (detail.isPending)
    return (
      <Drawer title="Membuka permintaan…" onClose={close}>
        <p role="status">Memuat surat dan kebutuhan tim.</p>
      </Drawer>
    );
  if (detail.error)
    return (
      <Drawer title="Permintaan belum tersedia" onClose={close}>
        <p role="alert">{detail.error.message}</p>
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
      eyebrow={`${KIND_LABELS[request.kind].toUpperCase()}${requiredLeaderRank(request) ? ` · RANK ${request.rank}` : " · BANTUAN WILAYAH"}`}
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
          <Clock3 size={10} />
          Estimasi {request.duration} hari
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
            ? "Selalu tersedia"
            : request.deadline
              ? `Batas terima: hari ${request.deadline}`
              : "Tanpa tenggat penerimaan"}
        </Badge>
      </div>
      <p className="g-body-copy">{request.description}</p>
      {institution ? (
        <p className="relation-quest-note">
          {institution.name} · Hubungan +{RELATION_SUCCESS} jika berhasil,{" "}
          {RELATION_FAILURE} jika gagal.
        </p>
      ) : null}
      <details className="c-fold">
        <summary>Surat lengkap</summary>
        <p className="g-body-copy">{request.briefing}</p>
      </details>
      {monster ? (
        <div className="w-matchup">
          <h3>
            {monster.name} ×{request.encounter!.count}
          </h3>
          <p>{monster.weakness}</p>
          <details className="c-fold">
            <summary>Stat dan kemampuan lawan</summary>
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
                  <strong>{skill.name}:</strong> {skill.description}
                </li>
              ))}
            </ul>
            {matchup?.notes
              .filter((note) => note.countered)
              .map((note) => (
                <p key={note.skillId}>{note.text}</p>
              ))}
          </details>
        </div>
      ) : null}
      <div className="g-detail-info">
        <div>
          <span>Pemberi permintaan</span>
          <strong>{request.issuer}</strong>
        </div>
        <div>
          <span>Imbalan penugasan</span>
          <strong>
            <Gold amount={formatGold(request.reward)} />
          </strong>
        </div>
      </div>
      <p className="g-section-note member-reward-note">
        30% imbalan dibagi rata kepada anggota yang kembali; sisanya masuk kas
        guild.
      </p>
      {request.equipmentRewards?.length ? (
        <p className="member-reward-note">
          Hadiah peralatan:{" "}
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
              Mulai Bab
            </Button>
          ) : (
            <p>
              Bab sudah dimulai. Lanjutkan hari untuk menerima kabar pertama.
            </p>
          )}
        </div>
      ) : request.status === "open" ? (
        <>
          <MissionAdvice
            request={request}
            members={members}
            roster={state.members}
            equipment={state.equipment}
            stance={stance}
            onStance={setStance}
            onRecommend={setSelected}
          />
          <h3 className="g-section-label">
            SUSUN TIM · PILIH {request.partySize}–4 ANGGOTA
          </h3>
          <p className="g-section-note" style={{ marginBottom: 13 }}>
            Pertimbangkan kemampuan, kondisi, dan keragaman job anggota.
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
                    <MemberStatus member={member} />
                  )}
                </div>
                <input
                  type="checkbox"
                  aria-label={`Pilih ${member.name}`}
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
          <div className="g-invoice">
            <span>Dana guild</span>
            <Gold amount={formatGold(state.gold)} />
            <span>Biaya persiapan ekspedisi</span>
            <strong>−{request.cost} G</strong>
            <span>Perkiraan kembali</span>
            <strong>Hari {state.day + request.duration}</strong>
          </div>
          <div className="g-drawer-actions">
            <Button variant="secondary" onClick={close}>
              Pertimbangkan dulu
            </Button>
            <Button
              disabled={
                state.busy ||
                selected.length < request.partySize ||
                !teamCertified(members, request) ||
                state.gold < request.cost
              }
              onClick={async () => {
                if (await state.dispatch(request.id, selected, stance)) close();
              }}
            >
              Utus {selected.length || ""} petualang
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
                ? `Tujuan di lokasi telah selesai. Tim sedang pulang dan tiba di guild pada hari ${expedition.returnDay}.`
                : expedition.outcome === "cancelled"
                  ? `Penugasan telah ditutup. Tim kembali pada hari ${expedition.returnDay}.`
                  : `Tim sedang menjalankan permintaan ini dan diperkirakan kembali pada hari ${expedition.returnDay}. Lanjutkan hari untuk mengikuti perkembangannya.`
              : request.status === "completed"
                ? "Permintaan telah diselesaikan. Laporan hasilnya tersedia di Buku Laporan."
                : "Pemberi permintaan telah menutup penerimaan untuk pekerjaan ini."}
          </p>
        </div>
      )}
    </Drawer>
  );
}
