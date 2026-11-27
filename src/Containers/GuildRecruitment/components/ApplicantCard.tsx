import { ChevronRight } from "lucide-react";
import { Money, JobLabel, Portrait, Badge } from "@/Components/GuildUI";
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
    <article className="game-applicant-row">
      <button
        className="game-row-open"
        onClick={() => onSelect(applicant.id)}
        aria-label={`Review ${applicant.member.name}`}
      >
        <Portrait member={applicant.member} size="small" />
        <span className="game-row-copy">
          <strong>{applicant.member.name}</strong>
          <JobLabel member={applicant.member} />
          <small>
            {learnedSkills(applicant.member)
              .map((skill) => skill.name)
              .join(" · ")}
          </small>
        </span>
        <span className="game-applicant-origin">
          <span>{applicant.member.origin}</span>
          {applicant.recommendation && (
            <Badge tone="gold">
              {graduateQualityLabels[applicant.recommendation.quality]}
            </Badge>
          )}
        </span>
        <Money amount={applicant.fee} />
        <ChevronRight size={18} className="game-chevron" />
      </button>
    </article>
  );
}
