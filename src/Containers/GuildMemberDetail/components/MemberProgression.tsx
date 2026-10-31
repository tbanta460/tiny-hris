"use client";
import { GraduationCap, Award, ArrowRight, Check } from "lucide-react";
import { roman } from "@/Data/guildPrototype";
import { Badge, Button, Meter, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import type { Adventurer } from "@/Types/guild";

export default function MemberProgression({
  member,
  onService,
}: {
  member: Adventurer;
  onService: (id: string) => void;
}) {
  const { examine, gold } = useGuildPrototypeStore();
  return (
    <div className="g-stack">
      <Panel
        title={`${member.job} ${roman(member.rank)} → ${roman(Math.min(5, member.rank + 1))}`}
        eyebrow="JALUR KOMPETENSI"
      >
        <div className="g-training-progress">
          <div>
            <span>Penguasaan rank saat ini</span>
            <strong>{member.xp}/100</strong>
          </div>
          <Meter value={member.xp} label="Penguasaan job" />
          <p>
            Pengalaman ekspedisi dan pendidikan meningkatkan penguasaan. Setelah
            mencapai 100%, anggota yang siap bertugas dapat mengikuti ujian
            kompetensi untuk naik rank.
          </p>
          <ul className="g-services">
            <li>
              <Check size={13} />
              Job {member.job} · Rank {roman(member.rank)}
            </li>
            <li>
              <Award size={13} />
              Penguasaan {member.xp >= 100 ? "terpenuhi" : "masih berkembang"}
            </li>
            <li>
              <GraduationCap size={13} />
              Biaya ujian 180 G
            </li>
          </ul>
          <Button
            disabled={
              member.xp < 100 ||
              member.status !== "ready" ||
              gold < 180 ||
              member.rank >= 5
            }
            onClick={() => examine(member.id)}
          >
            <Award size={15} />
            Ikuti ujian kompetensi
            <ArrowRight size={13} />
          </Button>
        </div>
      </Panel>
      <Panel title="Belajar bersama mentor" eyebrow="PENDIDIKAN DI AKADEMI">
        <div className="g-bio">
          <p>
            Akademi Solmere membantu anggota memperdalam kemampuan job dan
            mempersiapkan ujian. Selama pendidikan, anggota tidak tersedia untuk
            penugasan.
          </p>
          <div className="g-detail-info">
            <div>
              <span>Program awal</span>
              <strong>Pelatihan job & arkanum</strong>
            </div>
            <div>
              <span>Durasi & biaya</span>
              <strong>3 hari · 160 G</strong>
            </div>
          </div>
          {member.status === "academy" ? (
            <Badge tone="violet">
              Sedang belajar · kembali hari {member.availableDay}
            </Badge>
          ) : (
            <Button
              disabled={
                !["ready", "rest"].includes(member.status) || !!member.injury
              }
              onClick={() => onService("solmere")}
            >
              <GraduationCap size={15} />
              Tinjau program pendidikan
            </Button>
          )}
        </div>
      </Panel>
    </div>
  );
}
