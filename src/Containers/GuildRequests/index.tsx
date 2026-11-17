"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Search, Filter, ScrollText } from "lucide-react";
import { Badge, EmptyState } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import RequestCard from "./components/RequestCard";
import StoryShelf from "@/Components/GuildStories";
import DispatchDrawer from "./components/DispatchDrawer";

export default function GuildRequestsContainer() {
  const { requests, world } = useGuildPrototypeStore();
  const router = useRouter();
  const params = useSearchParams();
  const candidate = params.get("status") ?? "open";
  const filter = ["open", "active", "completed", "all"].includes(candidate)
    ? candidate
    : "open";
  const [search, setSearch] = useState("");
  const selected = params.get("request");
  const eventId = params.get("event");
  const eventQuery = eventId ? `&event=${encodeURIComponent(eventId)}` : "";
  const setFilter = (value: string) =>
    router.push(`/requests?status=${value}${eventQuery}`, { scroll: false });
  const setSelected = (id: string) =>
    router.push(
      `/requests?status=${filter}${eventQuery}&request=${encodeURIComponent(id)}`,
      { scroll: false },
    );
  const close = useCallback(
    () =>
      router.replace(`/requests?status=${filter}${eventQuery}`, {
        scroll: false,
      }),
    [router, filter, eventQuery],
  );
  const boardRequests = requests.filter(
    (request) =>
      request.kind !== "story" &&
      (!eventId || request.eventId === eventId) &&
      (!request.locationId ||
        world.discovered[request.locationId] !== undefined),
  );
  const visible = boardRequests.filter(
    (request) =>
      (filter === "all" || request.status === filter) &&
      `${request.title} ${request.location}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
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
              boardRequests.filter((request) => request.status === "open")
                .length
            }{" "}
            permintaan tersedia
          </Badge>
        </div>
      </header>
      {eventId ? (
        <div className="g-callout">
          <p>Menampilkan permintaan terkait kejadian ini.</p>
          <Link href="/requests">Semua permintaan →</Link>
        </div>
      ) : (
        <StoryShelf />
      )}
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
                  boardRequests.filter(
                    (request) => value === "all" || request.status === value,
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

      {selected ? (
        <DispatchDrawer requestId={selected} onClose={close} />
      ) : null}
    </>
  );
}
