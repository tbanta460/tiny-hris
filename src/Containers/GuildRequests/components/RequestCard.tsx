import {
  Compass,
  Pickaxe,
  Shield,
  Sprout,
  MapPin,
  Clock3,
  UsersRound,
} from "lucide-react";
import { Badge, Button, Gold } from "@/Components/GuildUI";
import { formatGold, KIND_LABELS } from "@/Data/guildPrototype";
import type { GuildRequest } from "@/Types/guild";
import { requiredLeaderRank } from "@/Data/memberProgression";
import { priorityLabel, requestPriority } from "@/Data/community";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function RequestCard({
  request,
  onSelect,
}: {
  request: GuildRequest;
  onSelect: (id: string) => void;
}) {
  const priority = useGuildPrototypeStore((state) =>
    requestPriority(request, state),
  );
  const Icon =
    request.kind === "hunt"
      ? Pickaxe
      : request.kind === "escort"
        ? Shield
        : request.kind === "gathering"
          ? Sprout
          : Compass;
  return (
    <article className="g-request-card">
      <div className="g-request-card-head">
        <span className="g-request-card-icon">
          <Icon size={20} strokeWidth={1.5} />
        </span>
        <Badge
          tone={
            request.status === "completed"
              ? "green"
              : request.status === "active"
                ? "blue"
                : request.status === "expired"
                  ? "rust"
                  : "neutral"
          }
        >
          {request.status === "active"
            ? "Dalam penugasan"
            : request.status === "completed"
              ? "Selesai"
              : request.status === "expired"
                ? "Ditutup"
                : requiredLeaderRank(request)
                  ? `Rank ${request.rank}`
                  : "Bantuan wilayah"}
        </Badge>
      </div>
      <div className="g-request-card-main">
        <span className="g-eyebrow">{KIND_LABELS[request.kind]}</span>
        {priority && request.status === "open" ? (
          <Badge
            tone={priority === 3 ? "rust" : priority === 2 ? "gold" : "neutral"}
          >
            {priorityLabel[priority]}
          </Badge>
        ) : null}
        <h3>{request.title}</h3>
        <p className="g-request-location">
          <MapPin size={11} />
          {request.location}
        </p>
        <p className="g-request-description">{request.description}</p>
        <div className="g-request-traits">
          {request.traits.map((trait) => (
            <Badge key={trait}>{trait}</Badge>
          ))}
        </div>
        <div className="g-request-card-meta">
          <span>
            <Clock3 size={12} />
            Estimasi {request.duration} hari
          </span>
          <span>
            <UsersRound size={12} />
            {request.partySize}–4 anggota
          </span>
          {request.deadline ? (
            <span>Batas terima: hari {request.deadline}</span>
          ) : null}
        </div>
      </div>
      <div className="g-request-card-foot">
        <Gold amount={formatGold(request.reward)} />
        <Button variant="secondary" onClick={() => onSelect(request.id)}>
          Baca permintaan<span aria-hidden="true">↗</span>
        </Button>
      </div>
    </article>
  );
}
