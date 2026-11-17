"use client";
import { GraduationCap, Award } from "lucide-react";
import { ATTRIBUTE_LABELS, roman } from "@/Data/guildPrototype";
import {
  examReadiness,
  levelRequirement,
  rankProgress,
} from "@/Data/memberProgression";
import { Badge, Button, Meter, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import type { Adventurer, Attribute } from "@/Types/guild";

export default function MemberProgression({
  member,
  onService,
}: {
  member: Adventurer;
  onService: (id: string) => void;
}) {
  const { examine, gold, busy } = useGuildPrototypeStore();
  const exam = examReadiness(member);
  const progress = rankProgress(member);
  return (
    <div className="g-stack">
      <Panel title={`Level ${member.level}`} eyebrow="PENGALAMAN ANGGOTA">
        <div className="g-training-progress">
          <div>
            <span>Menuju level berikutnya</span>
            <strong>
              {member.levelXp ?? 0}/{levelRequirement(member.level)} EXP
            </strong>
          </div>
          <Meter
            value={
              ((member.levelXp ?? 0) / levelRequirement(member.level)) * 100
            }
            label="Pengalaman level"
          />
        </div>
      </Panel>
      <Panel
        title={
          member.rank >= 5
            ? `${member.job} V · Rank tertinggi`
            : `${member.job} ${roman(member.rank)} → ${roman(member.rank + 1)}`
        }
        eyebrow="SERTIFIKASI PEKERJAAN"
      >
        <div className="g-training-progress">
          <div>
            <span>Progres sertifikasi</span>
            <strong>{progress}/100</strong>
          </div>
          <Meter value={progress} label="Progres sertifikasi" />
          <p>
            Penugasan memberi pengalaman lapangan. Pendidikan menyumbang
            maksimal 30 poin per rank.
          </p>
          <details className="c-fold">
            <summary>Persyaratan ujian</summary>
            <ul>
              <li>Progres sertifikasi: {progress}/100</li>
              <li>Pengalaman lapangan: {exam.field}/70</li>
              <li>
                Kemampuan bidang {member.job}: {exam.score}/{exam.required}
              </li>
              <li>Sehat, siap bertugas, dan stamina minimal 40.</li>
              <li>Biaya ujian: 180 G</li>
            </ul>
          </details>
          <Button
            disabled={busy || !exam.eligible || gold < 180}
            onClick={() => examine(member.id)}
          >
            <Award size={15} />
            Ikuti ujian · 180 G
          </Button>
        </div>
      </Panel>
      <Panel title="Latih kemampuan pilihan" eyebrow="PENDIDIKAN DI AKADEMI">
        <div className="g-bio">
          {member.status === "academy" ? (
            <>
              <Badge tone="violet">Kembali hari {member.availableDay}</Badge>
              <ul className="member-training-result">
                {Object.entries(member.training?.gains ?? {}).map(
                  ([key, value]) => (
                    <li key={key}>
                      {ATTRIBUTE_LABELS[key as Attribute]} +{value}
                    </li>
                  ),
                )}
              </ul>
            </>
          ) : (
            <>
              <p>
                Pilih hingga tiga kemampuan dasar. Tinjau hasil, durasi, dan
                biaya sebelum mendaftar.
              </p>
              <Button
                disabled={
                  busy ||
                  !["ready", "rest"].includes(member.status) ||
                  member.health < 70 ||
                  !!member.injury
                }
                onClick={() => onService("solmere")}
              >
                <GraduationCap size={15} />
                Pilih latihan
              </Button>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}
