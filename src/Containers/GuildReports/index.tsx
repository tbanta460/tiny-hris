"use client";
import { useState } from "react";
import { CheckCheck, BookOpen } from "lucide-react";
import { Button, EmptyState, Panel } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { useReportsListQuery } from "@/Stores/api/reports/useReportsListQuery";
import ReportEntry from "./components/ReportEntry";

export default function GuildReportsContainer() {
  const { account, readReports } = useGuildData();
  const [filter, setFilter] = useState("all");
  const query = useReportsListQuery(account.id, { type: filter });
  const reports =
    query.data?.pages.flatMap((page) => page.data.reports ?? []) ?? [];
  const visible = reports.filter(
    (report) =>
      filter === "all" ||
      (report.chapterId ? filter === "story" : report.type === filter),
  );
  return (
    <>
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow"> SMALL RECORDS, LONG JOURNEYS </span>
          <h1>Guild Report Ledger</h1>
          <p>
            {" "}
            Team reports, institution letters, and the consequences of your
            decisions are recorded here.{" "}
          </p>
        </div>
        <Button variant="secondary" onClick={readReports}>
          <CheckCheck size={14} /> Mark as read{" "}
        </Button>
      </header>
      <div className="g-toolbar">
        <div className="g-tabs" role="tablist" aria-label="Report type">
          {[
            ["all", "All records"],
            ["expedition", "Expedition"],
            ["academy", "Education"],
            ["health", "Health"],
            ["world", "Regional Chronicle"],
            ["story", "Main Story"],
            ["guild", "Finances"],
          ].map(([value, label]) => (
            <button
              role="tab"
              aria-selected={filter === value}
              key={value}
              className={filter === value ? "is-active" : ""}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="g-section-note">
          {reports.filter((report) => report.unread).length} unread{" "}
        </span>
      </div>
      <Panel title="Latest letters & records">
        <div className="g-report-list">
          {visible.map((report) => (
            <ReportEntry key={report.id} report={report} />
          ))}
          {!visible.length ? (
            <EmptyState
              icon={BookOpen}
              title="No records yet"
              description="New reports appear as activities progress and days advance."
            />
          ) : null}
        </div>
      </Panel>
      {query.isPending ? <p role="status">Opening report ledger…</p> : null}
      {query.error ? <p role="alert">{query.error.message}</p> : null}
      {query.hasNextPage ? (
        <Button
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {" "}
          Load more reports{" "}
        </Button>
      ) : null}
    </>
  );
}
