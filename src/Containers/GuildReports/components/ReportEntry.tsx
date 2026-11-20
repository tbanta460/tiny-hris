import { formatMoney } from "@/Data/currency";
import Link from "next/link";
import { Badge } from "@/Components/GuildUI";
import type { GuildReport } from "@/Types/guild";

const labels = {
  expedition: "Expedition report",
  academy: "Academy letter",
  health: "Health report",
  world: "Regional news",
  guild: "Guild record",
};
export default function ReportEntry({ report }: { report: GuildReport }) {
  return (
    <article className="g-report-entry">
      <div className="g-report-day">
        {" "}
        DAY<strong>{report.day}</strong>
      </div>
      <div>
        <Badge
          tone={
            report.type === "health"
              ? "rust"
              : report.type === "academy"
                ? "violet"
                : report.type === "world"
                  ? "gold"
                  : "green"
          }
        >
          {labels[report.type]}
        </Badge>
        <h3>{report.title}</h3>
        <p>{report.body}</p>
        {report.gold !== undefined ? (
          <strong
            className={report.gold >= 0 ? "g-text-green" : "g-text-rust"}
            style={{ fontSize: 11 }}
          >
            {report.gold >= 0 ? "+" : ""}
            {formatMoney(report.gold)}
          </strong>
        ) : null}
        {report.memberIds?.length ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 13 }}>
            {report.memberIds.map((id) => (
              <Link
                key={id}
                className="g-text-link"
                href={`/adventurers/${id}`}
              >
                {" "}
                View adventurer ↗{" "}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
