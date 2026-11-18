import { GraduationCap, Mail, ArrowUpRight } from "lucide-react";
import { Badge, Button, Gold, JobLabel, Portrait } from "@/Components/GuildUI";
import { graduateQualityLabels } from "@/Data/academyGraduation";
import type { Applicant } from "@/Types/guild";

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
        {applicant.source === "Rekomendasi akademi" ? (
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
          {graduateQualityLabels[applicant.recommendation.quality]} · Tahun{" "}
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
            {applicant.member.age} tahun · Lv. {applicant.member.level}
          </span>
        </div>
      </div>
      <p className="g-application-quote">“{applicant.motivation}”</p>
      <div className="g-application-details">
        <span>
          Kondisi awal
          <Badge tone="green" dot>
            Sehat & siap belajar
          </Badge>
        </span>
        <span>
          Asal
          <br />
          {applicant.member.origin}
        </span>
      </div>
      <div className="g-application-footer">
        <div>
          <span className="g-section-note">Biaya penerimaan</span>
          <br />
          <Gold amount={applicant.fee} />
        </div>
        <Button variant="secondary" onClick={() => onSelect(applicant.id)}>
          Tinjau profil
          <ArrowUpRight size={13} />
        </Button>
      </div>
    </article>
  );
}
