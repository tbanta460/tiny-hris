"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  JobLabel,
  MemberStatus,
  Meter,
  Panel,
  Portrait,
  TextLink,
} from "@/Components/GuildUI";

export default function MemberReadiness() {
  const members = useGuildPrototypeStore((state) => state.members);
  return (
    <Panel
      title="Kabar para petualang"
      eyebrow="ORANG-ORANG DI BALIK GUILD"
      action={<TextLink href="/adventurers">Semua anggota</TextLink>}
    >
      <div className="g-table-wrap">
        <table className="g-roster-table">
          <thead>
            <tr>
              <th>PETUALANG</th>
              <th>KONDISI</th>
              <th>MOOD</th>
              <th aria-label="Detail" />
            </tr>
          </thead>
          <tbody>
            {members.slice(0, 6).map((member) => (
              <tr key={member.id}>
                <td>
                  <Link
                    className="g-member-identity"
                    href={`/adventurers/${member.id}`}
                  >
                    <Portrait member={member} />
                    <span>
                      <span className="g-member-name">{member.name}</span>
                      <span className="g-member-sub">
                        <JobLabel member={member} />
                      </span>
                    </span>
                  </Link>
                </td>
                <td>
                  <MemberStatus member={member} />
                </td>
                <td>
                  <span
                    className={
                      member.mood >= 70 ? "g-text-green" : "g-text-rust"
                    }
                  >
                    {member.mood}%
                  </span>
                  <Meter
                    value={member.mood}
                    tone={member.mood >= 70 ? "green" : "gold"}
                    label={`Mood ${member.name}`}
                  />
                </td>
                <td>
                  <Link
                    className="g-icon-button"
                    href={`/adventurers/${member.id}`}
                    aria-label={`Lihat profil ${member.name}`}
                  >
                    <ArrowUpRight size={15} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="g-table-foot">
        <span>Perhatikan kondisi mereka sebelum memilih tim.</span>
        <span>{members.length} anggota</span>
      </div>
    </Panel>
  );
}
