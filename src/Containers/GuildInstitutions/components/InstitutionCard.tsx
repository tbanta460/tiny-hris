import { GraduationCap, HeartPulse, Hammer, ArrowUpRight } from "lucide-react";
import { Badge, Button, Meter } from "@/Components/GuildUI";
import type { Institution } from "@/Types/guild";

export default function InstitutionCard({
  institution,
  occupied,
  onSelect,
}: {
  institution: Institution;
  occupied: number;
  onSelect: (id: string) => void;
}) {
  const Icon =
    institution.type === "academy"
      ? GraduationCap
      : institution.type === "healing"
        ? HeartPulse
        : Hammer;
  return (
    <article className="g-institution-card">
      <div className={`g-institution-banner g-accent-${institution.accent}`}>
        <Icon size={54} strokeWidth={0.9} />
      </div>
      <div className="g-institution-content">
        <Badge tone={institution.partnership ? "green" : "gold"}>
          {institution.partnership ? "Mitra guild" : "Layanan umum"}
        </Badge>
        <h2 style={{ marginTop: 10 }}>{institution.name}</h2>
        <small>{institution.subtitle}</small>
        <p>{institution.description}</p>
        <div className="g-institution-relationship">
          <div>
            <span>Hubungan dengan guild</span>
            <strong>{institution.relationship}/100</strong>
          </div>
          <Meter
            value={institution.relationship}
            label={`Hubungan dengan ${institution.name}`}
          />
        </div>
        <div className="g-institution-meta">
          <span>
            {institution.type === "forge"
              ? "Pemeliharaan tersedia"
              : `${institution.capacity - occupied} tempat tersedia`}
          </span>
          <span>
            {institution.type === "academy" ? "Program 2–7 hari" : `${institution.type === "forge" ? 70 : institution.price} G / layanan`}
          </span>
        </div>
        <Button variant="secondary" onClick={() => onSelect(institution.id)}>
          Hubungi lembaga
          <ArrowUpRight size={13} />
        </Button>
      </div>
    </article>
  );
}
