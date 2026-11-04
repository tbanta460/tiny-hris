"use client";
import { useState } from "react";
import { CheckCheck, BookOpen } from "lucide-react";
import GuildShell from "@/Components/GuildShell";
import { Button, EmptyState, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import ReportEntry from "./components/ReportEntry";

export default function GuildReportsContainer() {
  const { reports, readReports } = useGuildPrototypeStore();
  const [filter, setFilter] = useState("all");
  const visible = reports.filter(
    (report) =>
      filter === "all" ||
      (report.chapterId ? filter === "story" : report.type === filter),
  );
  return (
    <GuildShell section="Buku Laporan">
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">
            CATATAN KECIL, PERJALANAN YANG PANJANG
          </span>
          <h1>Buku Laporan Guild</h1>
          <p>
            Kabar dari tim, surat lembaga, dan akibat dari keputusan Anda
            tersimpan di sini.
          </p>
        </div>
        <Button variant="secondary" onClick={readReports}>
          <CheckCheck size={14} />
          Tandai sudah dibaca
        </Button>
      </header>
      <div className="g-toolbar">
        <div className="g-tabs" role="tablist" aria-label="Jenis laporan">
          {[
            ["all", "Semua catatan"],
            ["expedition", "Ekspedisi"],
            ["academy", "Pendidikan"],
            ["health", "Kesehatan"],
            ["world", "Kronik Wilayah"],
            ["story", "Main Story"],
            ["guild", "Keuangan"],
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
          {reports.filter((report) => report.unread).length} belum dibaca
        </span>
      </div>
      <Panel title="Surat & catatan terbaru">
        <div className="g-report-list">
          {visible.map((report) => (
            <ReportEntry key={report.id} report={report} />
          ))}
          {!visible.length ? (
            <EmptyState
              icon={BookOpen}
              title="Belum ada catatan"
              description="Laporan baru akan muncul setelah kegiatan berlangsung dan hari berganti."
            />
          ) : null}
        </div>
      </Panel>
    </GuildShell>
  );
}
