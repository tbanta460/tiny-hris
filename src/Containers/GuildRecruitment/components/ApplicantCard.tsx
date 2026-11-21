import { GraduationCap, Mail, ArrowUpRight } from "lucide-react";
import { Badge, Button, Money, JobLabel, Portrait } from "@/Components/GuildUI";
import { graduateQualityLabels } from "@/Data/academyGraduation";
import type { Applicant } from "@/Types/guild";
import { learnedSkills } from "@/Data/memberSkills";

export default function ApplicantCard({
  applicant,
  onSelect,
}: {
  applicant: Applicant;
  onSelect: (id: string) => void;
}) {
  return (
    <article className="g-application-card">
      <span className="g-application-source">
        {applicant.source === "Academy recommendation" ? (
          <GraduationCap size={13} />
        ) : (
          <Mail size={12} />
        )}{" "}
        {applicant.source}
      </span>
      {applicant.recommendation ? (
        <Badge
          tone={
            applicant.recommendation.quality === "excellent" ? "violet" : "gold"
          }
        >
          {graduateQualityLabels[applicant.recommendation.quality]} · Year{" "}
          {applicant.recommendation.year}
        </Badge>
      ) : null}
      <div className="g-application-profile">
        <Portrait member={applicant.member} size="large" />
        <div>
          <h2>{applicant.member.name}</h2>
          <JobLabel member={applicant.member} />
          <br />
          <span className="g-section-note">
            {applicant.member.age} years · Lv. {applicant.member.level}
          </span>
        </div>
      </div>
      <p className="g-application-quote">“{applicant.motivation}”</p>
      <p className="g-section-note">
        {learnedSkills(applicant.member)
          .map((skill) => `${skill.name} (${skill.kind}, Tier ${skill.tier})`)
          .join(" · ")}
      </p>
      <div className="g-application-details">
        <span>
          {" "}
          Initial condition{" "}
          <Badge tone="green" dot>
            {" "}
            Healthy & ready to learn{" "}
          </Badge>
        </span>
        <span>
          {" "}
          Origin <br />
          {applicant.member.origin}
        </span>
      </div>
      <div className="g-application-footer">
        <div>
          <span className="g-section-note">Recruitment fee</span>
          <br />
          <Money amount={applicant.fee} />
        </div>
        <Button variant="secondary" onClick={() => onSelect(applicant.id)}>
          {" "}
          Review profile <ArrowUpRight size={13} />
        </Button>
      </div>
    </article>
  );
}
