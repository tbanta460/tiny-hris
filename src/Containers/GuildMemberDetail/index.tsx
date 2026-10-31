"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UsersRound } from "lucide-react";
import GuildShell from "@/Components/GuildShell";
import { EmptyState } from "@/Components/GuildUI";
import GuildServiceDrawer from "@/Components/GuildServiceDrawer";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import MemberIdentity from "./components/MemberIdentity";
import MemberOverview from "./components/MemberOverview";
import MemberProgression from "./components/MemberProgression";
import MemberHistory from "./components/MemberHistory";
import MemberEquipment from "./components/MemberEquipment";

export default function GuildMemberDetailContainer({
  memberId,
}: {
  memberId: string;
}) {
  const members = useGuildPrototypeStore((state) => state.members);
  const member = members.find((entry) => entry.id === memberId);
  const [tab, setTab] = useState("overview");
  const [service, setService] = useState<string | null>(null);
  const close = useCallback(() => setService(null), []);
  return (
    <GuildShell section="Profil Petualang">
      <header className="g-page-heading">
        <div>
          <Link className="g-text-link" href="/adventurers">
            <ArrowLeft size={12} />
            Kembali ke anggota guild
          </Link>
          <h1 style={{ marginTop: 12 }}>Satu nama, banyak kemungkinan.</h1>
        </div>
        <span className="g-section-note">PROFIL PETUALANG</span>
      </header>
      {member ? (
        <div className="g-profile-layout">
          <div>
            <MemberIdentity member={member} onService={setService} />
          </div>
          <div className="g-profile-main">
            <div
              className="g-tabs"
              role="tablist"
              aria-label="Informasi petualang"
            >
              {[
                ["overview", "Profil & kemampuan"],
                ["progression", "Pendidikan & rank"],
                ["history", "Riwayat"],
                ["equipment", "Perlengkapan"],
              ].map(([value, label]) => (
                <button
                  role="tab"
                  aria-selected={tab === value}
                  key={value}
                  className={tab === value ? "is-active" : ""}
                  onClick={() => setTab(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === "overview" ? (
              <MemberOverview member={member} />
            ) : tab === "progression" ? (
              <MemberProgression member={member} onService={setService} />
            ) : tab === "history" ? (
              <MemberHistory memberId={member.id} />
            ) : (
              <MemberEquipment memberId={member.id} />
            )}
          </div>
        </div>
      ) : (
        <section className="g-panel">
          <EmptyState
            icon={UsersRound}
            title="Petualang belum tercatat"
            description="Anggota ini belum bergabung atau tidak tersedia dalam skenario saat ini."
          >
            <Link className="g-button g-button-primary" href="/adventurers">
              Kembali ke daftar anggota
            </Link>
          </EmptyState>
        </section>
      )}
      {service && member ? (
        <GuildServiceDrawer
          institutionId={service}
          memberId={member.id}
          onClose={close}
        />
      ) : null}
    </GuildShell>
  );
}
