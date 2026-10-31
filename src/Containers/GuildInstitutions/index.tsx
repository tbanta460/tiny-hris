"use client";
import { useCallback, useState } from "react";
import { Handshake, Check } from "lucide-react";
import GuildShell from "@/Components/GuildShell";
import GuildServiceDrawer from "@/Components/GuildServiceDrawer";
import { Button, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import InstitutionCard from "./components/InstitutionCard";

export default function GuildInstitutionsContainer() {
  const { institutions, members, partner, gold } = useGuildPrototypeStore();
  const [selected, setSelected] = useState<string | null>(null);
  const close = useCallback(() => setSelected(null), []);
  return (
    <GuildShell section="Relasi & Lembaga">
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">
            GUILD YANG KUAT TIDAK BERDIRI SENDIRI
          </span>
          <h1>Jaringan yang Bisa Diandalkan</h1>
          <p>
            Bangun hubungan dengan pihak yang membantu anggota tumbuh, pulih,
            dan kembali bertualang.
          </p>
        </div>
        <span className="g-section-note">
          {institutions.filter((institution) => institution.partnership).length}{" "}
          mitra aktif
        </span>
      </header>
      <div className="g-institution-grid">
        {institutions.map((institution) => (
          <InstitutionCard
            key={institution.id}
            institution={institution}
            occupied={
              members.filter(
                (member) =>
                  member.status ===
                  (institution.type === "academy" ? "academy" : "treatment"),
              ).length
            }
            onSelect={setSelected}
          />
        ))}
      </div>
      <div style={{ marginTop: 25 }}>
        <Panel
          title="Kesepakatan kerja sama"
          eyebrow="KEPERCAYAAN DIBANGUN DARI WAKTU KE WAKTU"
        >
          <div className="g-member-task-list">
            {institutions.map((institution) => (
              <article
                key={institution.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 16,
                }}
              >
                <div>
                  <h3>
                    <Handshake
                      size={14}
                      style={{ display: "inline", marginRight: 7 }}
                    />
                    {institution.name}
                  </h3>
                  <p>
                    {institution.partnership
                      ? "Kerja sama aktif. Penggunaan layanan membantu menjaga hubungan baik."
                      : "Bangun kerja sama awal dengan iuran 150 G untuk mempererat hubungan."}
                  </p>
                </div>
                {institution.partnership ? (
                  <span
                    className="g-text-green"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 10,
                    }}
                  >
                    <Check size={13} />
                    Aktif
                  </span>
                ) : (
                  <Button
                    disabled={gold < 150}
                    variant="secondary"
                    onClick={() => partner(institution.id)}
                  >
                    Jalin kerja sama
                  </Button>
                )}
              </article>
            ))}
          </div>
        </Panel>
      </div>
      {selected ? (
        <GuildServiceDrawer institutionId={selected} onClose={close} />
      ) : null}
    </GuildShell>
  );
}
