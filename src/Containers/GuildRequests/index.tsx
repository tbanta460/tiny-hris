"use client";
import { useCallback, useState } from "react";
import { Search, Filter, RefreshCw, ScrollText } from "lucide-react";
import GuildShell from "@/Components/GuildShell";
import { Badge, EmptyState } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import RequestCard from "./components/RequestCard";
import StoryRequest from "./components/StoryRequest";
import DispatchDrawer from "./components/DispatchDrawer";

export default function GuildRequestsContainer() {
  const requests = useGuildPrototypeStore((state) => state.requests);
  const [filter, setFilter] = useState("open");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const close = useCallback(() => setSelected(null), []);
  const story = requests.find(
    (request) => request.kind === "story" && request.status !== "completed",
  );
  const visible = requests.filter(
    (request) =>
      request.kind !== "story" &&
      (filter === "all" || request.status === filter) &&
      `${request.title} ${request.location}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <GuildShell section="Papan Permintaan">
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">PEKERJAAN MENUNGGU SEBUAH KEPUTUSAN</span>
          <h1>Papan Permintaan</h1>
          <p>
            Setiap surat datang dengan harapan. Pilih pekerjaan yang sesuai
            dengan kemampuan guild.
          </p>
        </div>
        <div className="g-heading-actions">
          <Badge tone="gold">
            <ScrollText size={11} />
            {
              requests.filter((request) => request.status === "open").length
            }{" "}
            permintaan tersedia
          </Badge>
        </div>
      </header>
      <StoryRequest request={story} onSelect={setSelected} />
      <div className="g-toolbar">
        <div className="g-tabs" role="tablist" aria-label="Status permintaan">
          {[
            ["open", "Tersedia"],
            ["active", "Dalam penugasan"],
            ["completed", "Selesai"],
            ["all", "Semua"],
          ].map(([value, label]) => (
            <button
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={filter === value ? "is-active" : ""}
              key={value}
              onClick={() => setFilter(value)}
            >
              {label}
              <span>
                {
                  requests.filter(
                    (request) =>
                      request.kind !== "story" &&
                      (value === "all" || request.status === value),
                  ).length
                }
              </span>
            </button>
          ))}
        </div>
        <label className="g-search">
          <Search size={14} />
          <input
            placeholder="Cari permintaan atau lokasi…"
            aria-label="Cari permintaan"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Filter size={12} />
        </label>
      </div>
      {visible.length ? (
        <div className="g-request-grid">
          {visible.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              onSelect={setSelected}
            />
          ))}
        </div>
      ) : (
        <div className="g-panel">
          <EmptyState
            icon={ScrollText}
            title="Belum ada surat di bagian ini"
            description="Coba kategori lain atau ubah kata pencarian. Permintaan baru dapat tiba ketika hari berganti."
          />
        </div>
      )}
      <p className="g-board-footer">
        <RefreshCw size={12} />
        Slot permintaan biasa yang kosong diisi saat hari berganti. Cerita utama
        tidak kedaluwarsa.
      </p>
      {selected ? (
        <DispatchDrawer requestId={selected} onClose={close} />
      ) : null}
    </GuildShell>
  );
}
