import GuildShell from "@/Components/GuildShell";
import CouncilDesk from "./components/CouncilDesk";
import "./council.css";

export default function GuildDashboardContainer() {
  return (
    <GuildShell>
      <CouncilDesk />
    </GuildShell>
  );
}
