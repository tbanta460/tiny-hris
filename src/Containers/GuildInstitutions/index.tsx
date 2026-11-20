"use client";
import { useCallback, useState } from "react";
import GuildServiceDrawer from "@/Components/GuildServiceDrawer";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { relationTiers } from "@/Data/institutions";
import InstitutionCard from "./components/InstitutionCard";

export default function GuildInstitutionsContainer({
  initialInstitution,
}: {
  initialInstitution?: string;
}) {
  const { institutions, members } = useGuildData();
  const [selected, setSelected] = useState<string | null>(
    initialInstitution ?? null,
  );
  const close = useCallback(() => setSelected(null), []);
  return (
    <>
      <header className="g-page-heading">
        <div>
          <h1>Institutions & Relations</h1>
          <p>
            {" "}
            Complete institution requests to improve service prices and
            turnaround times.{" "}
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
        <summary>Relationship effects</summary>
        <div className="relation-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Relationship</th>
                <th>Price</th>
                <th>Education / treatment</th>
              </tr>
            </thead>
            <tbody>
              {relationTiers.map((tier) => (
                <tr key={tier.min}>
                  <td>
                    {tier.min}–{tier.max} · {tier.label}
                  </td>
                  <td>{tier.pricePercent}% of base price</td>
                  <td>
                    {tier.extraDays > 0
                      ? `+${tier.extraDays} days`
                      : tier.extraDays < 0
                        ? "−1 day, minimum 1 day"
                        : "Base duration"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {" "}
          Successful institution work: relationship +8. Failure after accepting:
          −2. Leaving a request open does not reduce the relationship. Event
          work does not affect relationships.{" "}
        </p>
      </details>
      {selected ? (
        <GuildServiceDrawer institutionId={selected} onClose={close} />
      ) : null}
    </>
  );
}
