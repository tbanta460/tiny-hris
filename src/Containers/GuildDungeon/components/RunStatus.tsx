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
      ? "Bos dikalahkan"
      : run.outcome === "fallen"
        ? "Tim gugur"
        : "Mundur"
    : run.phase === "returning"
      ? "Perjalanan pulang"
      : run.phase === "boss"
        ? "Menuju bos"
        : "Menjelajah";
  return (
    <section
      className={`dungeon-run ${completed ? "is-completed" : ""}`}
      aria-label="Ekspedisi Silverdeep"
    >
      <div className="dungeon-run-heading">
        <strong>Lantai {run.floor}</strong>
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
          Estimasi kembali {Math.max(0, run.returnDay - day)} hari lagi
        </p>
      ) : null}
      <details className="dungeon-log">
        <summary>Catatan ekspedisi</summary>
        <ol>
          {run.log.map((entry, index) => (
            <li key={index}>
              <small>Hari {entry.day}</small>
              <span>{entry.text}</span>
            </li>
          ))}
        </ol>
      </details>
      {completed && run.outcome !== "fallen" ? (
        <Link className="g-text-link" href="/inventory?tab=loot">
          Lihat hasil perlengkapan →
        </Link>
      ) : null}
    </section>
  );
}
