"use client";
import { useCallback, useState } from "react";
import { UserRoundPlus, TrendingUp, Info } from "lucide-react";
import { Badge, EmptyState } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import ApplicantCard from "./components/ApplicantCard";
import ApplicantReview from "./components/ApplicantReview";

export default function GuildRecruitmentContainer() {
  const { applicants, capacity, members, publicTrust } =
    useGuildPrototypeStore();
  const [selected, setSelected] = useState<string | null>(null);
  const close = useCallback(() => setSelected(null), []);
  return (
    <>
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">SEBUAH AWAL UNTUK KISAH YANG BARU</span>
          <h1>Pintu Guild Terbuka</h1>
          <p>
            Pilih anggota karena potensi dan kebutuhan tim. Setiap penerimaan
            adalah sebuah komitmen.
          </p>
        </div>
        <Badge
          tone={
            members.filter((entry) => entry.status !== "dead").length < capacity
              ? "green"
              : "rust"
          }
        >
          <UserRoundPlus size={12} />
          {capacity -
            members.filter((entry) => entry.status !== "dead").length}{" "}
          tempat tersedia
        </Badge>
      </header>
      <div className="g-callout" style={{ marginBottom: 25 }}>
        <TrendingUp size={20} />
        <div>
          <h3 style={{ fontSize: 11, marginBottom: 4 }}>
            Dungeon baru meningkatkan minat petualang.
          </h3>
          <p>
            Kepercayaan pada guild: {publicTrust}/100. Pendidikan,
            kesejahteraan, dan rekam jejak guild menentukan alasan mereka
            memilih Anda.
          </p>
        </div>
      </div>
      {applicants.length ? (
        <div className="g-member-grid">
          {applicants.map((applicant) => (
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
            title="Semua pendaftaran sudah ditinjau"
            description="Anggota yang diterima tersedia di halaman Anggota Guild. Skenario awal menyediakan tiga kandidat untuk mengevaluasi alur penerimaan."
          />
        </section>
      )}
      <p className="g-board-footer">
        <Info size={13} />
        Menerima anggota menambah biaya harian. Pastikan tersedia pekerjaan,
        kesempatan belajar, dan tempat beristirahat.
      </p>
      {selected ? (
        <ApplicantReview applicantId={selected} onClose={close} />
      ) : null}
    </>
  );
}
