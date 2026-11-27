import {
  Compass,
  Pickaxe,
  Shield,
  Sprout,
  MapPin,
  Clock3,
  ChevronRight,
} from "lucide-react";
import { Badge, Money } from "@/Components/GuildUI";
import { formatMoney, KIND_LABELS } from "@/Data/guildPrototype";
import type { GuildRequest } from "@/Types/guild";
import { requiredLeaderRank } from "@/Data/memberProgression";
import { priorityLabel, requestPriority } from "@/Data/community";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";

export default function RequestCard({
  request,
  onSelect,
}: {
  request: GuildRequest;
  onSelect: (id: string) => void;
}) {
  const priority = useGuildData((state) => requestPriority(request, state));
  const Icon =
    request.kind === "hunt"
      ? Pickaxe
      : request.kind === "escort"
        ? Shield
        : request.kind === "gathering"
          ? Sprout
          : Compass;
  return (
    <article className="game-request-row">
      <button
        className="game-row-open"
        onClick={() => onSelect(request.id)}
        aria-label={`Open request: ${request.title}`}
      >
        <span className="game-row-icon">
          <Icon size={24} strokeWidth={1.5} />
        </span>
        <span className="game-row-copy">
          <strong>{request.title}</strong>
          <span className="game-row-meta">
            <span>
              <MapPin size={13} />
              {request.location}
            </span>
            <span>{KIND_LABELS[request.kind]}</span>
          </span>
        </span>
        <span className="game-request-status">
          {request.status === "open" ? (
            <>
              <Badge>
                {requiredLeaderRank(request)
                  ? `Rank ${request.rank}`
                  : "Regional assistance"}
              </Badge>
              {priority && priority > 1 ? (
                <Badge tone={priority === 3 ? "rust" : "gold"}>
                  {priorityLabel[priority]}
                </Badge>
              ) : null}
            </>
          ) : (
            <Badge
              tone={
                request.status === "active"
                  ? "blue"
                  : request.status === "completed"
                    ? "green"
                    : "rust"
              }
            >
              {request.status === "active"
                ? "On assignment"
                : request.status === "completed"
                  ? "Completed"
                  : "Closed"}
            </Badge>
          )}
        </span>
        <span className="game-request-duration">
          <Clock3 size={14} />
          {request.duration} {request.duration === 1 ? "day" : "days"}
        </span>
        <Money amount={formatMoney(request.reward)} />
        <ChevronRight size={18} className="game-chevron" />
      </button>
      {request.deadline && (
        <small className="game-request-deadline">
          Accept by day {request.deadline}
        </small>
      )}
    </article>
  );
}
