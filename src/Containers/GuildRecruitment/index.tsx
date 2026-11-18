"use client";
import { useCallback, useState } from "react";
import { UserRoundPlus } from "lucide-react";
import { Badge, EmptyState } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { graduationPeriod } from "@/Data/academyGraduation";
import ApplicantCard from "./components/ApplicantCard";
import ApplicantReview from "./components/ApplicantReview";

export default function GuildRecruitmentContainer({
  initialSource = "public",
}: {
  initialSource?: "public" | "academy";
}) {
  const { applicants, capacity, members, day } = useGuildPrototypeStore();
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
          <h1>Pendaftaran Anggota</h1>
          <p>Bandingkan kemampuan, kebutuhan tim, dan biaya penerimaan.</p>
        </div>
        <Badge tone={space ? "green" : "rust"}>
          <UserRoundPlus size={12} />
          {space} tempat tersedia
        </Badge>
      </header>
      <div className="g-tabs" role="tablist" aria-label="Sumber pendaftaran">
        {[
          ["public", `Pendaftaran umum (${regular.length})`],
          ["academy", `Rekomendasi akademi (${graduates.length})`],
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
          <h2>Angkatan Tahun {period.year}</h2>
          <p>
            {period.active
              ? `Tersedia hingga Hari 5 Musim Dingin · tersisa ${period.remaining} hari.`
              : "Rekomendasi tersedia selama 10 hari: Hari 26 Musim Gugur–Hari 5 Musim Dingin."}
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
                  ? "Semua rekomendasi sudah diterima"
                  : "Rekomendasi sedang tidak tersedia"
                : "Belum ada pendaftaran baru"
            }
            description={
              source === "academy"
                ? "Akademi mengirim rekomendasi lulusan menjelang Musim Dingin. Kualitas calon mengikuti hubungan saat angkatan diterbitkan."
                : "Anggota yang sudah diterima dapat dilihat di Anggota Guild."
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
