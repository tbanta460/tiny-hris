"use client";
import { Moon, GraduationCap, HeartPulse } from "lucide-react";
import { formatGold } from "@/Data/guildPrototype";
import { memberStamina, staminaTone } from "@/Data/memberCondition";
import {
  Button,
  JobLabel,
  MemberStatus,
  Meter,
  Portrait,
} from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import type { Adventurer } from "@/Types/guild";

export default function MemberIdentity({
  member,
  onService,
}: {
  member: Adventurer;
  onService: (id: string) => void;
}) {
  const rest = useGuildPrototypeStore((state) => state.rest);
  const available = ["ready", "rest"].includes(member.status);
  const stamina = memberStamina(member);
  const condition = [
    ["Kesehatan", member.health, "green"],
    ["Mood", member.mood, member.mood >= 65 ? "green" : "gold"],
    ["Stamina", stamina, staminaTone(stamina)],
    ["Kepercayaan pada guild", member.trust, "green"],
  ] as const;
  return (
    <aside className="g-panel g-profile-card">
      <Portrait member={member} size="hero" />
      <h2>{member.name}</h2>
      <JobLabel member={member} />
      <MemberStatus member={member} />
      {member.death ? (
        <p className="member-death-note">
          Gugur pada hari {member.death.day}. {member.death.cause}. Riwayat
          anggota tetap tersimpan.
        </p>
      ) : null}
      <p>
        {member.age} tahun · {member.origin}
        <br />
        {member.activity}
      </p>
      <p className="member-wallet">
        Uang pribadi <strong>{formatGold(member.gold ?? 0)} G</strong>
      </p>
      <div className="g-profile-stats">
        {condition.map(([label, value, tone]) => (
          <div key={label}>
            <div className="g-profile-stat-label">
              <span>{label}</span>
              <strong>{value}%</strong>
            </div>
            <Meter value={value} tone={tone} label={label} />
          </div>
        ))}
      </div>
      <Button
        disabled={!available || !!member.injury}
        onClick={() => onService("solmere")}
      >
        <GraduationCap size={14} />
        Kirim ke akademi
      </Button>
      <Button
        disabled={!available}
        variant={member.injury ? "danger" : "secondary"}
        onClick={() => onService("whitehaven")}
      >
        <HeartPulse size={14} />
        Jadwalkan perawatan
      </Button>
      <Button
        disabled={!available}
        variant="ghost"
        onClick={() => rest(member.id)}
      >
        <Moon size={14} />
        Jadwalkan istirahat
      </Button>
    </aside>
  );
}
