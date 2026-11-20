"use client";
import { useCallback, useState } from "react";
import { UserRoundPlus } from "lucide-react";
import { Badge, EmptyState } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { graduationPeriod } from "@/Data/academyGraduation";
import ApplicantCard from "./components/ApplicantCard";
import ApplicantReview from "./components/ApplicantReview";

export default function GuildRecruitmentContainer({
  initialSource = "public",
}: {
  initialSource?: "public" | "academy";
}) {
  const { applicants, capacity, members, day } = useGuildData();
  const [source, setSource] = useState(initialSource);
  const [selected, setSelected] = useState<string | null>(null);
  const close = useCallback(() => setSelected(null), []);
  const period = graduationPeriod(day);
  const graduates = applicants.filter(
    (applicant) => !!applicant.recommendation,
  );
  const regular = applicants.filter((applicant) => !applicant.recommendation);
  const visible = source === "academy" ? graduates : regular;
  const space = Math.max(
    0,
    capacity - members.filter((member) => member.status !== "dead").length,
  );
  return (
    <>
      <header className="g-page-heading">
        <div>
          <h1>Member Recruitment</h1>
          <p>Compare attributes, team needs, and recruitment costs.</p>
        </div>
        <Badge tone={space ? "green" : "rust"}>
          <UserRoundPlus size={12} />
          {space} places available{" "}
        </Badge>
      </header>
      <div className="g-tabs" role="tablist" aria-label="Application source">
        {[
          ["public", `Open applications (${regular.length})`],
          ["academy", `Academy recommendations (${graduates.length})`],
        ].map(([value, label]) => (
          <button
            role="tab"
            aria-selected={source === value}
            className={source === value ? "is-active" : ""}
            key={value}
            onClick={() => setSource(value as "public" | "academy")}
          >
            {label}
          </button>
        ))}
      </div>
      {source === "academy" ? (
        <div className="graduation-banner">
          <h2>Year cohort {period.year}</h2>
          <p>
            {period.active
              ? `Available through Winter 5 · remaining ${period.remaining} days.`
              : "Recommendations are available for 10 days: Autumn 26–Winter 5."}
          </p>
        </div>
      ) : null}
      {visible.length ? (
        <div className="g-member-grid">
          {visible.map((applicant) => (
            <ApplicantCard
              key={applicant.id}
              applicant={applicant}
              onSelect={setSelected}
            />
          ))}
        </div>
      ) : (
        <section className="g-panel">
          <EmptyState
            icon={UserRoundPlus}
            title={
              source === "academy"
                ? period.active
                  ? "All recommended graduates have been recruited"
                  : "Recommendations unavailable"
                : "No new applications"
            }
            description={
              source === "academy"
                ? "The academy recommends graduates before winter. Candidate quality reflects your relationship when the cohort is published."
                : "Recruited adventurers appear in Guild Members."
            }
          />
        </section>
      )}
      {selected ? (
        <ApplicantReview applicantId={selected} onClose={close} />
      ) : null}
    </>
  );
}
