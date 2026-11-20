"use client";
import { formatMoney } from "@/Data/currency";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { useCallback } from "react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { Badge, Button, Drawer } from "@/Components/GuildUI";

import { useReportsListQuery } from "@/Stores/api/reports/useReportsListQuery";

export default function DaySummary({ onClose }: { onClose: () => void }) {
  const { day, account } = useGuildData();
  const query = useReportsListQuery(account.id, { day });
  const reports =
    query.data?.pages.flatMap((page) => page.data.reports ?? []) ?? [];
  const close = useCallback(() => onClose(), [onClose]);
  return (
    <Drawer
      title="A new day, a new chapter."
      eyebrow={`MORNING REPORT · DAY ${day}`}
      onClose={close}
    >
      <p className="g-body-copy">
        {" "}
        The latest letters and reports have arrived. Here is what changed since
        yesterday.{" "}
      </p>
      <div className="g-summary-list">
        {query.isPending ? <p role="status">Loading today’s reports…</p> : null}
        {query.error ? <p role="alert">{query.error.message}</p> : null}
        {reports
          .filter((report) => report.day === day)
          .map((report) => (
            <article key={report.id}>
              <span className="g-summary-check">
                <Check size={15} />
              </span>
              <div>
                <Badge tone={report.type === "world" ? "gold" : "green"}>
                  {report.type === "expedition"
                    ? "Expedition"
                    : report.type === "academy"
                      ? "Education"
                      : report.type === "health"
                        ? "Health"
                        : report.type === "guild"
                          ? "Finances"
                          : "Regional news"}
                </Badge>
                <h3>{report.title}</h3>
                <p>{report.body}</p>
                {report.gold !== undefined ? (
                  <strong
                    className={
                      report.gold >= 0 ? "g-text-green" : "g-text-rust"
                    }
                  >
                    {report.gold >= 0 ? "+" : ""}
                    {formatMoney(report.gold)}
                  </strong>
                ) : null}
              </div>
            </article>
          ))}
      </div>
      <div className="g-drawer-actions">
        <Link
          className="g-button g-button-secondary"
          href="/reports"
          onClick={close}
        >
          {" "}
          Open report ledger <ArrowRight size={15} />
        </Link>
        <Button onClick={close}>Begin managing</Button>
      </div>
    </Drawer>
  );
}
