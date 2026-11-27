import Link from "next/link";
import { GraduationCap, HeartPulse, Hammer, ChevronRight } from "lucide-react";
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
  const quote = institutionQuote(institution);
  return (
    <article className="game-institution-row">
      <span className="game-row-icon">
        <Icon size={27} strokeWidth={1.5} />
      </span>
      <div className="game-row-copy">
        <h2>{institution.name}</h2>
        <p>{institution.subtitle}</p>
        <div className="game-row-links">
          <Link href={`/requests?institution=${institution.id}`}>
            Requests <ChevronRight size={13} />
          </Link>
          {institution.type === "academy" && (
            <Link href="/recruitment?source=academy">
              Graduates <ChevronRight size={13} />
            </Link>
          )}
        </div>
      </div>
      <div className="game-relationship">
        <span>
          Relationship<strong>{institution.relationship}/100</strong>
        </span>
        <Meter
          value={institution.relationship}
          label={`Relationship with ${institution.name}`}
        />
        <Badge
          tone={
            institution.relationship >= 75
              ? "green"
              : institution.relationship < 50
                ? "rust"
                : "gold"
          }
        >
          {relationTier(institution.relationship).label}
        </Badge>
      </div>
      <div className="game-service">
        <small>
          {institution.type === "academy"
            ? `${Math.max(0, institution.capacity - occupied)} places available`
            : institution.type === "healing"
              ? `${quote.days} days`
              : "Stock & repairs"}
        </small>
        {institution.type !== "academy" && (
          <ServicePrice base={quote.baseCost} amount={quote.cost} />
        )}
        <Button variant="secondary" onClick={() => onSelect(institution.id)}>
          {institution.type === "forge"
            ? "Visit forge"
            : institution.type === "healing"
              ? "Treatment"
              : "Training"}
          <ChevronRight size={14} />
        </Button>
      </div>
    </article>
  );
}
