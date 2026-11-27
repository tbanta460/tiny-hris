import Link from "next/link";
import { memberStamina, staminaTone } from "@/Data/memberCondition";
import { ChevronRight } from "lucide-react";
import { JobLabel, MemberStatus, Portrait, Meter } from "@/Components/GuildUI";
import type { Adventurer } from "@/Types/guild";

export default function MemberCard({ member }: { member: Adventurer }) {
  const stamina = memberStamina(member);
  return (
    <Link
      className={`game-member-row${member.status === "dead" ? " is-dead" : ""}`}
      href={`/adventurers/${member.id}`}
    >
      <Portrait member={member} size="small" />
      <span className="game-member-identity">
        <strong>{member.name}</strong>
        <JobLabel member={member} />
        <small>
          Lv. {member.level} · Trust {member.trust}%
        </small>
      </span>
      <span className="game-member-status">
        <MemberStatus member={member} />
        {member.status !== "ready" && <small>{member.activity}</small>}
      </span>
      <span className="game-member-vitals">
        {[
          {
            label: "Health",
            value: member.health,
            tone: member.health < 50 ? "rust" : "green",
          },
          {
            label: "Mood",
            value: member.mood,
            tone: member.mood < 65 ? "gold" : "green",
          },
          { label: "Stamina", value: stamina, tone: staminaTone(stamina) },
        ].map(({ label, value, tone }) => (
          <span key={label}>
            <span>
              {label}
              <strong>{value}%</strong>
            </span>
            <Meter
              value={value}
              tone={tone}
              label={`${member.name} ${label}`}
            />
          </span>
        ))}
      </span>
      <ChevronRight size={18} className="game-chevron" />
    </Link>
  );
}
