"use client";
import { Moon, GraduationCap, HeartPulse } from "lucide-react";
import { formatMoney } from "@/Data/guildPrototype";
import { memberStamina, staminaTone } from "@/Data/memberCondition";
import {
  Button,
  JobLabel,
  MemberStatus,
  Meter,
  Portrait,
} from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import type { Adventurer } from "@/Types/guild";
import { qualityLabels } from "@/Data/memberBalance";
import { Badge } from "@/Components/GuildUI";

export default function MemberIdentity({
  member,
  onService,
}: {
  member: Adventurer;
  onService: (id: string) => void;
}) {
  const rest = useGuildData((state) => state.rest);
  const available = ["ready", "rest"].includes(member.status);
  const stamina = memberStamina(member);
  const condition = [
    ["Health", member.health, "green"],
    ["Mood", member.mood, member.mood >= 65 ? "green" : "gold"],
    ["Stamina", stamina, staminaTone(stamina)],
    ["Trust in the guild", member.trust, "green"],
  ] as const;
  return (
    <aside className="g-panel g-profile-card">
      <Portrait member={member} size="hero" />
      <h2>{member.name}</h2>
      <JobLabel member={member} />
      <MemberStatus member={member} />
      {member.startingQuality ? (
        <Badge
          tone={
            member.startingQuality === "excellent"
              ? "violet"
              : member.startingQuality === "promising"
                ? "gold"
                : "neutral"
          }
        >
          {qualityLabels[member.startingQuality]}
        </Badge>
      ) : null}
      {member.death ? (
        <p className="member-death-note">
          {" "}
          Fell on day {member.death.day}. {member.death.cause}. This member’s
          history is preserved.{" "}
        </p>
      ) : null}
      <p>
        {member.age} years · {member.origin}
        <br />
        {member.activity}
      </p>
      <p className="member-wallet">
        {" "}
        Personal funds <strong>{formatMoney(member.gold ?? 0)}</strong>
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
        <GraduationCap size={14} /> Send to academy{" "}
      </Button>
      <Button
        disabled={!available}
        variant={member.injury ? "danger" : "secondary"}
        onClick={() => onService("whitehaven")}
      >
        <HeartPulse size={14} /> Schedule treatment{" "}
      </Button>
      <Button
        disabled={!available}
        variant="ghost"
        onClick={() => rest(member.id)}
      >
        <Moon size={14} /> Schedule rest{" "}
      </Button>
    </aside>
  );
}
