import { skillCategory } from "@/Data/tactics";
import Link from "next/link";
import { skillDescription } from "@/Data/memberSkills";
import type { MemberSkill } from "@/Types/skills";

export default function SkillCard({
  skill,
  carried,
}: {
  skill: MemberSkill;
  carried?: boolean;
}) {
  return (
    <article className="skill-card" id={`skill-${skill.id}`}>
      <div className="skill-card-heading">
        <Link href={`/jobs?skill=${skill.id}`}>{skill.name}</Link>
        {carried ? <small className="skill-carried">Equipped</small> : null}
      </div>
      <small>
        {skill.kind === "active"
          ? `Active Â· ${skillCategory(skill)}`
          : "Passive"}{" "}
        · {skill.job} · Tier {skill.tier}
      </small>
      <p>{skillDescription(skill)}</p>
    </article>
  );
}
