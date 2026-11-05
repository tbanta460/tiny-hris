"use client";
import { useCallback, useState } from "react";
import { Clock3, MapPin, ShieldCheck, ArrowRight, Info } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { priorityLabel, requestPriority } from "@/Data/community";
import { isChapterReady } from "@/Data/story";
import { monsterById, encounterAdvantage } from "@/Data/monsters";
import {
  canDeploy,
  formatGold,
  KIND_LABELS,
  teamReadiness,
} from "@/Data/guildPrototype";
import {
  Badge,
  Button,
  Drawer,
  Gold,
  JobLabel,
  MemberStatus,
  Meter,
  Portrait,
} from "@/Components/GuildUI";

export default function DispatchDrawer({
  requestId,
  onClose,
}: {
  requestId: string;
  onClose: () => void;
}) {
  const state = useGuildPrototypeStore();
  const [selected, setSelected] = useState<string[]>([]);
  const close = useCallback(onClose, [onClose]);
  const request = state.requests.find((entry) => entry.id === requestId);
  if (!request) return null;
  const priority = requestPriority(request, state);
  const monster = request.encounter && monsterById(request.encounter.monsterId);
  const storyReady =
    request.kind !== "story" || isChapterReady(state, request.id);
  const members = state.members.filter((member) =>
    selected.includes(member.id),
  );
  const readiness = teamReadiness(members, request);
  const expedition = state.expeditions.find(
    (entry) => entry.requestId === requestId && entry.status === "active",
  );
  return (
    <Drawer
      wide
      title={request.title}
      eyebrow={`${KIND_LABELS[request.kind].toUpperCase()} · PERMINTAAN RANK ${request.rank}`}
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
          {request.duration} hari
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
      <p className="g-body-copy">{request.briefing}</p>
      {monster ? (
        <div className="w-matchup">
          <h3>
            {monster.name} ×{request.encounter!.count}
          </h3>
          <p>
            {monster.grouping} · {monster.element} ·{" "}
            {monster.remains === "corpse"
              ? "Meninggalkan bangkai"
              : "Menjadi kristal"}
          </p>
          <p>{monster.weakness}</p>
          {members.length ? (
            <p>
              Penyesuaian kesiapan dari lawan dan susunan tim{" "}
              {encounterAdvantage(members, request) > 0 ? "+" : ""}
              {encounterAdvantage(members, request)} poin.
            </p>
          ) : null}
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
        <div>
          <span>Biaya persiapan</span>
          <strong>{request.cost} G</strong>
        </div>
        <div>
          <span>Waktu yang diperlukan</span>
          <strong>{request.duration} hari perjalanan</strong>
        </div>
      </div>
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
                        Lelah {member.fatigue}%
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
          <div className="g-readiness">
            <div className="g-readiness-top">
              <span>
                <ShieldCheck
                  size={13}
                  style={{ display: "inline", marginRight: 5 }}
                />
                Kesiapan tim
              </span>
              <strong>{readiness}%</strong>
            </div>
            <Meter
              value={readiness}
              tone={readiness >= request.recommended ? "green" : "gold"}
              label="Kesiapan tim ekspedisi"
            />
            <p>
              {members.length
                ? `Rekomendasi kesiapan ${request.recommended}%. ${readiness >= request.recommended ? "Tim siap menghadapi kebutuhan penugasan." : "Pertimbangkan anggota tambahan atau persiapkan kondisi mereka."}`
                : "Pilih anggota untuk melihat perkiraan kesiapan tim."}
            </p>
          </div>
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
                state.gold < request.cost
              }
              onClick={async () => {
                if (await state.dispatch(request.id, selected)) close();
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
              ? `Tim sedang menjalankan permintaan ini dan diperkirakan kembali pada hari ${expedition.returnDay}. Lanjutkan hari untuk mengikuti perkembangannya.`
              : request.status === "completed"
                ? "Permintaan telah diselesaikan. Laporan hasilnya tersedia di Buku Laporan."
                : "Pemberi permintaan telah menutup penerimaan untuk pekerjaan ini."}
          </p>
        </div>
      )}
    </Drawer>
  );
}
