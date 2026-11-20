import Link from "next/link";
import { GraduationCap, HeartPulse, Hammer, ArrowUpRight } from "lucide-react";
import { Badge, Button, Meter } from "@/Components/GuildUI";
import ServicePrice from "@/Components/GuildUI/ServicePrice";
import { institutionQuote, relationTier } from "@/Data/institutions";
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
  const tier = relationTier(institution.relationship);
  const quote = institutionQuote(institution);
  return (
    <article className="g-institution-card">
      <div className={`g-institution-banner g-accent-${institution.accent}`}>
        <Icon size={45} strokeWidth={1} />
      </div>
      <div className="g-institution-content">
        <Badge
          tone={
            institution.relationship >= 75
              ? "green"
              : institution.relationship < 50
                ? "rust"
                : "gold"
          }
        >
          {tier.label}
        </Badge>
        <h2 style={{ marginTop: 10 }}>{institution.name}</h2>
        <small>{institution.subtitle}</small>
        <div className="g-institution-relationship">
          <div>
            <span>Relationship</span>
            <strong>{institution.relationship}/100</strong>
          </div>
          <Meter
            value={institution.relationship}
            label={`Relationship with ${institution.name}`}
          />
        </div>
        <div className="g-institution-meta">
          <span>
            {institution.type === "forge"
              ? "Maintain stock"
              : institution.type === "academy"
                ? `${Math.max(0, institution.capacity - occupied)} places available`
                : `${quote.days} days of treatment`}
          </span>
          {institution.type !== "academy" ? (
            <ServicePrice base={quote.baseCost} amount={quote.cost} />
          ) : null}
        </div>
        <Button variant="secondary" onClick={() => onSelect(institution.id)}>
          {institution.type === "forge"
            ? "Supplies & repairs"
            : "Choose service"}
          <ArrowUpRight size={13} />
        </Button>
        <Link
          className="g-text-link relation-jobs-link"
          href={`/requests?institution=${institution.id}`}
        >
          {" "}
          Institution requests →{" "}
        </Link>
        {institution.type === "academy" ? (
          <Link
            className="g-text-link relation-jobs-link"
            href="/recruitment?source=academy"
          >
            {" "}
            Graduate recommendations →{" "}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
