"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Search, Filter, ScrollText } from "lucide-react";
import { Badge, EmptyState } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import RequestCard from "./components/RequestCard";
import StoryShelf from "@/Components/GuildStories";
import { isEventWork } from "@/Data/memberProgression";
import DispatchDrawer from "./components/DispatchDrawer";

import { useRequestsListQuery } from "@/Stores/api/requests/useRequestsListQuery";

export default function GuildRequestsContainer() {
  const account = useGuildData((state) => state.account);

  const { world, institutions } = useGuildData();
  const router = useRouter();
  const params = useSearchParams();
  const candidate = params.get("status") ?? "open";
  const filter = ["open", "active", "completed", "all"].includes(candidate)
    ? candidate
    : "open";
  const [search, setSearch] = useState("");
  const selected = params.get("request");
  const eventId = params.get("event");
  const institutionId = params.get("institution");
  const rank = ["I", "II", "III", "IV", "V"].includes(params.get("rank") ?? "")
    ? params.get("rank")!
    : "all";
  const selectRank = (value: string) => {
    const next = new URLSearchParams(params.toString());
    next.delete("request");
    if (value === "all") next.delete("rank");
    else next.set("rank", value);
    router.push(`/requests?${next.toString()}`, { scroll: false });
  };
  const institution = institutions.find((entry) => entry.id === institutionId);
  const eventQuery = `${rank !== "all" ? `&rank=${rank}` : ""}${eventId ? `&event=${encodeURIComponent(eventId)}` : ""}${institutionId ? `&institution=${encodeURIComponent(institutionId)}` : ""}`;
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
  const listQuery = useRequestsListQuery(account.id, true, {
    status: filter,
    search,
    rank: rank === "all" ? undefined : rank,
    event: eventId ?? undefined,
    institution: institutionId ?? undefined,
  });
  const requests =
    listQuery.data?.pages.flatMap((page) => page.data.requests ?? []) ?? [];
  const statusCounts = listQuery.data?.pages[0].statusCounts ?? {};
  const boardRequests = requests.filter(
    (request) =>
      request.kind !== "story" &&
      (!eventId || request.eventId === eventId) &&
      (!institutionId ||
        (request.institutionId === institutionId && !isEventWork(request))) &&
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
          <span className="g-eyebrow">WORK AWAITS YOUR DECISION</span>
          <h1>Request Board</h1>
          <p>
            {" "}
            Every letter carries a hope. Choose work suited to your guild’s
            abilities.{" "}
          </p>
        </div>
        <div className="g-heading-actions">
          <Badge tone="gold">
            <ScrollText size={11} />
            {statusCounts.open ?? 0} available requests{" "}
          </Badge>
        </div>
      </header>
      {eventId || institutionId ? (
        <div className="g-callout">
          <p>
            {institutionId
              ? `Assignment ${institution?.name ?? "institution"}.`
              : "Showing requests related to this incident."}
          </p>
          <Link href="/requests">All requests →</Link>
        </div>
      ) : (
        <StoryShelf />
      )}
      <div className="g-toolbar">
        <div className="g-tabs" role="tablist" aria-label="Request status">
          {[
            ["open", "Available"],
            ["active", "On assignment"],
            ["completed", "Completed"],
            ["all", "All"],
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
              <span>{statusCounts[value] ?? 0}</span>
            </button>
          ))}
        </div>
        <label className="g-search">
          <span>Rank</span>
          <select
            aria-label="Request rank"
            value={rank}
            onChange={(e) => selectRank(e.target.value)}
          >
            {["all", "I", "II", "III", "IV", "V"].map((value) => (
              <option value={value} key={value}>
                {value === "all" ? "All ranks" : `Rank ${value}`}
              </option>
            ))}
          </select>
        </label>
        <label className="g-search">
          <Search size={14} />
          <input
            placeholder="Search requests or locations…"
            aria-label="Search requests"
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
            title="No letters in this section"
            description="Try another category or search term. New requests may arrive as days advance."
          />
        </div>
      )}

      {selected ? (
        <DispatchDrawer requestId={selected} onClose={close} />
      ) : null}
      {listQuery.hasNextPage ? (
        <button
          className="g-button g-button-secondary"
          disabled={listQuery.isFetchingNextPage}
          onClick={() => void listQuery.fetchNextPage()}
        >
          {" "}
          Load more{" "}
        </button>
      ) : null}
      {listQuery.isPending ? <p role="status">Opening request board…</p> : null}
      {listQuery.error ? <p role="alert">{listQuery.error.message}</p> : null}
    </>
  );
}
