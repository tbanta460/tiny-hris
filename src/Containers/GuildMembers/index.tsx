"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, UserRoundPlus, UsersRound } from "lucide-react";
import { Badge, EmptyState } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import MemberCard from "./components/MemberCard";

import { useMembersListQuery } from "@/Stores/api/members/useMembersListQuery";

export default function GuildMembersContainer() {
  const account = useGuildData((state) => state.account);

  const { capacity, counts } = useGuildData();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [job, setJob] = useState("all");
  const listQuery = useMembersListQuery(account.id, true, {
    search,
    status: filter,
    job,
  });
  const members =
    listQuery.data?.pages.flatMap((page) => page.data.members ?? []) ?? [];
  const visible = members.filter(
    (member) =>
      (filter === "fallen"
        ? member.status === "dead"
        : member.status !== "dead") &&
      (filter === "fallen" ||
        filter === "all" ||
        (filter === "care"
          ? !!member.injury || member.status === "treatment"
          : member.status === filter)) &&
      (job === "all" || member.job === job) &&
      member.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow"> EVERY MEMBER HAS A JOURNEY </span>
          <h1>The Adventurers</h1>
          <p>
            {" "}
            Discover their potential. Watch their condition. Build a team that
            can rely on one another.{" "}
          </p>
        </div>
        <div className="g-heading-actions">
          <Badge>
            {counts.members}/{capacity} places occupied{" "}
          </Badge>
          <Link className="g-button g-button-primary" href="/recruitment">
            <UserRoundPlus size={14} /> Review applicants{" "}
          </Link>
        </div>
      </header>
      <div className="g-toolbar">
        <div className="g-tabs" role="tablist" aria-label="Member condition">
          {[
            ["all", "All members"],
            ["ready", "Ready"],
            ["expedition", "Expedition"],
            ["academy", "Education"],
            ["care", "Health"],
            ["fallen", "Fallen"],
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
        <div style={{ display: "flex", gap: 8 }}>
          <label className="g-search">
            <Search size={14} />
            <input
              aria-label="Search adventurers"
              placeholder="Search adventurers…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <select
            className="g-select"
            style={{ width: 110 }}
            aria-label="Filter job"
            value={job}
            onChange={(event) => setJob(event.target.value)}
          >
            {["all", "Warrior", "Archer", "Mage", "Priest"].map((value) => (
              <option key={value} value={value}>
                {value === "all" ? "All jobs" : value}
              </option>
            ))}
          </select>
        </div>
      </div>
      {visible.length ? (
        <div className="g-member-grid">
          {visible.map((member) => (
            <MemberCard key={member.id} member={member} />
          ))}
        </div>
      ) : (
        <section className="g-panel">
          <EmptyState
            icon={UsersRound}
            title="No members in this category"
            description="Adjust filters or search to find other members."
          />
        </section>
      )}
      <p className="g-board-footer">
        {" "}
        Members in training, treatment, or expeditions become available when
        their activities end.{" "}
      </p>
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
      {listQuery.isPending ? <p role="status">Loading adventurers…</p> : null}
      {listQuery.error ? <p role="alert">{listQuery.error.message}</p> : null}
    </>
  );
}
