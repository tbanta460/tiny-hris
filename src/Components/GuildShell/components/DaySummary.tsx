"use client";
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
      title="Hari baru, cerita baru."
      eyebrow={`LAPORAN PAGI · HARI ${day}`}
      onClose={close}
    >
      <p className="g-body-copy">
        Surat dan kabar terbaru sudah tiba di meja Anda. Berikut perkembangan
        guild sejak kemarin.
      </p>
      <div className="g-summary-list">
        {query.isPending ? <p role="status">Membuka kabar hari ini…</p> : null}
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
                    ? "Ekspedisi"
                    : report.type === "academy"
                      ? "Pendidikan"
                      : report.type === "health"
                        ? "Kesehatan"
                        : report.type === "guild"
                          ? "Keuangan"
                          : "Kabar wilayah"}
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
                    {report.gold} G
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
          Buka buku laporan
          <ArrowRight size={15} />
        </Link>
        <Button onClick={close}>Mulai mengelola</Button>
      </div>
    </Drawer>
  );
}
