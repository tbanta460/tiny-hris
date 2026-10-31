import Link from "next/link";
import { Badge } from "@/Components/GuildUI";
import type { GuildReport } from "@/Types/guild";

const labels = {
  expedition: "Laporan ekspedisi",
  academy: "Surat akademi",
  health: "Kabar kesehatan",
  world: "Kabar wilayah",
  guild: "Catatan guild",
};
export default function ReportEntry({ report }: { report: GuildReport }) {
  return (
    <article className="g-report-entry">
      <div className="g-report-day">
        HARI<strong>{report.day}</strong>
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
            {report.gold} G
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
                Lihat petualang ↗
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
