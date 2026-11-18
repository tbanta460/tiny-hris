"use client";
import { useCallback, useState } from "react";
import GuildServiceDrawer from "@/Components/GuildServiceDrawer";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { relationTiers } from "@/Data/institutions";
import InstitutionCard from "./components/InstitutionCard";

export default function GuildInstitutionsContainer({
  initialInstitution,
}: {
  initialInstitution?: string;
}) {
  const { institutions, members } = useGuildPrototypeStore();
  const [selected, setSelected] = useState<string | null>(
    initialInstitution ?? null,
  );
  const close = useCallback(() => setSelected(null), []);
  return (
    <>
      <header className="g-page-heading">
        <div>
          <h1>Relasi & Lembaga</h1>
          <p>
            Tuntaskan pekerjaan lembaga untuk memperoleh harga dan waktu layanan
            yang lebih baik.
          </p>
        </div>
      </header>
      <div className="g-institution-grid">
        {institutions.map((institution) => (
          <InstitutionCard
            key={institution.id}
            institution={institution}
            occupied={
              institution.type === "forge"
                ? 0
                : members.filter(
                    (member) =>
                      member.status ===
                      (institution.type === "academy"
                        ? "academy"
                        : "treatment"),
                  ).length
            }
            onSelect={setSelected}
          />
        ))}
      </div>
      <details className="relation-rules c-fold">
        <summary>Pengaruh hubungan</summary>
        <div className="relation-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Hubungan</th>
                <th>Harga</th>
                <th>Pendidikan / perawatan</th>
              </tr>
            </thead>
            <tbody>
              {relationTiers.map((tier) => (
                <tr key={tier.min}>
                  <td>
                    {tier.min}–{tier.max} · {tier.label}
                  </td>
                  <td>{tier.pricePercent}% harga dasar</td>
                  <td>
                    {tier.extraDays > 0
                      ? `+${tier.extraDays} hari`
                      : tier.extraDays < 0
                        ? "−1 hari, minimal 1 hari"
                        : "Durasi dasar"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Berhasil menyelesaikan pekerjaan lembaga: hubungan +8. Gagal setelah
          menerima tugas: −2. Membiarkan pekerjaan tetap tersedia tidak
          menurunkan hubungan. Tugas event tidak mengubah relasi.
        </p>
      </details>
      {selected ? (
        <GuildServiceDrawer institutionId={selected} onClose={close} />
      ) : null}
    </>
  );
}
