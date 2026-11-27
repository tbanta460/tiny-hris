"use client";
import { BookOpen, Castle, ScrollText } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import HomeRow from "./HomeRow";

export default function GuildActivity() {
  const { counts } = useGuildData();
  const teams = counts.expeditions + counts.dungeonRuns;
  return (
    <section className="desk-activity" aria-labelledby="activity-title">
      <div className="desk-section-heading">
        <h2 id="activity-title">On assignment</h2>
        <span>
          {teams} {teams === 1 ? "team" : "teams"}
        </span>
      </div>
      {counts.expeditions > 0 && (
        <HomeRow
          href="/requests?status=active"
          icon={ScrollText}
          title={`${counts.expeditions} ${counts.expeditions === 1 ? "team working" : "teams working"} on requests`}
        />
      )}
      {counts.dungeonRuns > 0 && (
        <HomeRow
          href="/world/silverdeep"
          icon={Castle}
          title={`${counts.dungeonRuns} ${counts.dungeonRuns === 1 ? "team exploring" : "teams exploring"} Silverdeep`}
        />
      )}
      {!teams && <p className="desk-no-assignment">No teams away.</p>}
      <HomeRow
        href="/reports"
        icon={BookOpen}
        title="Report Ledger"
        meta={counts.unread ? `${counts.unread} unread` : "All read"}
      />
    </section>
  );
}
