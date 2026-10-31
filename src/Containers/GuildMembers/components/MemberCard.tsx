import Link from "next/link";
import { ArrowUpRight, Heart, Activity } from "lucide-react";
import { JobLabel, MemberStatus, Portrait } from "@/Components/GuildUI";
import type { Adventurer } from "@/Types/guild";

export default function MemberCard({ member }: { member: Adventurer }) {
  return (
    <Link className="g-member-card" href={`/adventurers/${member.id}`}>
      <div className="g-member-card-top">
        <Portrait member={member} size="large" />
        <div>
          <h3>{member.name}</h3>
          <JobLabel member={member} />
          <br />
          <MemberStatus member={member} />
        </div>
      </div>
      <p className="g-member-card-activity">{member.activity}</p>
      <div className="g-member-card-stats">
        <div>
          <span>Kesehatan</span>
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
          <span>Kelelahan</span>
          <strong
            style={{ color: member.fatigue > 50 ? "#b1855d" : "#8c987d" }}
          >
            {member.fatigue}
            <small>%</small>
          </strong>
        </div>
      </div>
      <div className="g-member-card-foot">
        <span>
          <Heart size={10} style={{ display: "inline" }} /> {member.trust}%
          kepercayaan · Lv. {member.level}
        </span>
        <ArrowUpRight size={15} />
      </div>
      <span className="sr-only">
        <Activity />
        Buka profil lengkap {member.name}
      </span>
    </Link>
  );
}
