import Link from "next/link";
import { memberStamina, staminaTone } from "@/Data/memberCondition";
import { ArrowUpRight, Heart, Activity } from "lucide-react";
import { Badge, JobLabel, MemberStatus, Portrait } from "@/Components/GuildUI";
import { qualityLabels } from "@/Data/memberBalance";
import type { Adventurer } from "@/Types/guild";

export default function MemberCard({ member }: { member: Adventurer }) {
  const stamina = memberStamina(member);
  const tone = staminaTone(stamina);
  return (
    <Link
      className={`g-member-card ${member.status === "dead" ? "is-dead" : ""}`}
      href={`/adventurers/${member.id}`}
    >
      <div className="g-member-card-top">
        <Portrait member={member} size="large" />
        <div>
          <h3>{member.name}</h3>
          <JobLabel member={member} />
          <br />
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
        </div>
      </div>
      <p className="g-member-card-activity">{member.activity}</p>
      <div className="g-member-card-stats">
        <div>
          <span>Health</span>
          <strong>
            {member.health}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>Mood</span>
          <strong style={member.mood < 65 ? { color: "#b1855d" } : undefined}>
            {member.mood}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>Stamina</span>
          <strong
            style={{
              color:
                tone === "green"
                  ? "#8c987d"
                  : tone === "gold"
                    ? "#b1855d"
                    : "#a5533c",
            }}
          >
            {stamina}
            <small>%</small>
          </strong>
        </div>
      </div>
      <div className="g-member-card-foot">
        <span>
          <Heart size={10} style={{ display: "inline" }} /> {member.trust}%
          trust · Lv. {member.level}
        </span>
        <ArrowUpRight size={15} />
      </div>
      <span className="sr-only">
        <Activity /> Open full profile {member.name}
      </span>
    </Link>
  );
}
