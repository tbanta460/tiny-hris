import Link from "next/link";
import type { DungeonRun } from "@/Types/dungeon";
import type { Adventurer } from "@/Types/guild";
import { Badge } from "@/Components/GuildUI";

export default function RunStatus({
  run,
  members,
  day,
}: {
  run: DungeonRun;
  members: Adventurer[];
  day: number;
}) {
  const completed = run.phase === "completed";
  const status = completed
    ? run.outcome === "cleared"
      ? "Boss defeated"
      : run.outcome === "fallen"
        ? "Team lost"
        : "Retreated"
    : run.phase === "returning"
      ? "Returning journey"
      : run.phase === "boss"
        ? "Approaching the boss"
        : "Exploring";
  return (
    <section
      className={`dungeon-run ${completed ? "is-completed" : ""}`}
      aria-label="Silverdeep expedition"
    >
      <div className="dungeon-run-heading">
        <strong>Floor {run.floor}</strong>
        <Badge
          tone={
            run.outcome === "fallen" ? "rust" : completed ? "neutral" : "gold"
          }
        >
          {status}
        </Badge>
      </div>
      <p>
        {run.memberIds
          .map(
            (id) =>
              members.find((member) => member.id === id)?.name.split(" ")[0],
          )
          .filter(Boolean)
          .join(", ")}
      </p>
      {!completed ? (
        <p className="dungeon-muted">
          {" "}
          Estimated return {Math.max(0, run.returnDay - day)} days
          remaining{" "}
        </p>
      ) : null}
      <details className="dungeon-log">
        <summary>Expedition log</summary>
        <ol>
          {run.log.map((entry, index) => (
            <li key={index}>
              <small>Day {entry.day}</small>
              <span>{entry.text}</span>
            </li>
          ))}
        </ol>
      </details>
      {completed && run.outcome !== "fallen" ? (
        <Link className="g-text-link" href="/inventory?tab=loot">
          {" "}
          View equipment rewards →{" "}
        </Link>
      ) : null}
    </section>
  );
}
