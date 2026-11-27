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
    <section
      className="game-member-overview"
      aria-label={`${member.name} condition`}
    >
      <div className="game-member-summary">
        <Portrait member={member} size="large" />
        <div>
          <JobLabel member={member} />
          <MemberStatus member={member} />
          {member.startingQuality && (
            <Badge>{qualityLabels[member.startingQuality]}</Badge>
          )}
          <p>
            {member.age} years · {member.origin}
          </p>
          {member.status !== "ready" && <small>{member.activity}</small>}
        </div>
        <div className="game-personal-funds">
          <span>Personal funds</span>
          <strong>{formatMoney(member.gold ?? 0)}</strong>
        </div>
      </div>
      {member.death ? (
        <p className="member-death-note">
          {" "}
          Fell on day {member.death.day}. {member.death.cause}. This member’s
          history is preserved.{" "}
        </p>
      ) : null}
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

      <div className="game-member-actions">
        <Button
          disabled={!available || !!member.injury}
          onClick={() => onService("solmere")}
        >
          <GraduationCap size={14} /> Send to academy{" "}
        </Button>
        {member.status === "expedition" ? (
          <p className="g-section-note">Member is on assignment.</p>
        ) : null}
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
      </div>
      <details className="c-fold">
        <summary>Condition &amp; recovery</summary>
        <p>
          Healthy members on standby recover 12 stamina and 1 mood per day.
          Scheduled rest restores 40 stamina and 3 mood. Mood recovery stops at
          75 and never lowers a higher mood.
        </p>
        <p>
          Training and treatment restore up to 3 mood, stopping at 85. Routine
          work does not increase mood. Untreated injuries and unmet daily needs
          reduce mood and trust.
        </p>
        {(member.underRankAssignments ?? 0) >= 2 ? (
          <p>
            Repeated assignments well below this member&apos;s rank may reduce
            trust. Emergency work is exempt.
          </p>
        ) : null}
      </details>
    </section>
  );
}
