import GuildShell from "@/Components/GuildShell";
import GuildOverview from "./components/GuildOverview";
import MemberReadiness from "./components/MemberReadiness";
import OngoingActivities from "./components/OngoingActivities";
import GuildAttention from "./components/GuildAttention";
import GuildTrends from "./components/GuildTrends";
import RequestHighlights from "./components/RequestHighlights";

export default function GuildDashboardContainer() {
  return (
    <GuildShell>
      <GuildOverview />
      <div className="g-dashboard-grid">
        <div className="g-stack">
          <MemberReadiness />
          <OngoingActivities />
          <RequestHighlights />
        </div>
        <div className="g-stack">
          <GuildAttention />
          <GuildTrends />
        </div>
      </div>
    </GuildShell>
  );
}
