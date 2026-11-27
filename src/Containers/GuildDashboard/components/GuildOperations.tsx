"use client";
import { ScrollText, UsersRound, UserRoundPlus } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import HomeRow from "./HomeRow";

export default function GuildOperations() {
  const { counts } = useGuildData();
  return (
    <section className="desk-operations" aria-labelledby="business-title">
      <h2 id="business-title">Guild business</h2>
      <HomeRow
        href="/requests"
        icon={ScrollText}
        title="Request Board"
        meta={`${counts.requests} available`}
      />
      <HomeRow
        href="/adventurers"
        icon={UsersRound}
        title="Guild Members"
        meta={`${counts.ready}/${counts.members} ready`}
      />
      <HomeRow
        href="/recruitment"
        icon={UserRoundPlus}
        title="Recruitment"
        meta={`${counts.applicants} ${counts.applicants === 1 ? "applicant" : "applicants"}`}
      />
    </section>
  );
}
