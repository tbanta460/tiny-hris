"use client";
import GovernmentControls from "./components/GovernmentControls";
import CalendarControls from "./components/CalendarControls";
import ForestControls from "./components/ForestControls";
import EpidemicControls from "./components/EpidemicControls";
import { Button } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import SettlementAttackStatus, {
  GuildEventOverview,
} from "@/Components/GuildWorld/AttackStatus";
import { attackProfiles, attackTiers } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import AttackControls from "./components/AttackControls";
import SeasonSchedule from "./components/SeasonSchedule";

export default function GuildAdminContainer() {
  const state = useGuildData();
  return (
    <>
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">VALENWOOD TEST DESK</span>
          <h1>Admin · Event Testing</h1>
          <p>
            {" "}
            Test monster attacks, forest fires, migrations, and water outbreaks.
            Stored schedules remain unchanged on reload.{" "}
          </p>
        </div>
      </header>
      {!state.adminEnabled ? (
        <div className="g-panel">
          <h2>Debug panel disabled</h2>
          <p>
            {" "}
            Available on development servers or when GUILD_DEBUG_ADMIN=true is
            configured on the server.{" "}
          </p>
        </div>
      ) : !state.eventSystem ? (
        <div className="g-panel">
          <p>Use Reset Data to start a fresh test scenario.</p>
        </div>
      ) : (
        <>
          <GovernmentControls />
          <CalendarControls key={state.resetGeneration} />
          <ForestControls key={`forests-${state.resetGeneration}`} />
          <GuildEventOverview />
          <EpidemicControls />
          <div className="a-admin-grid">
            <AttackControls />
            <SeasonSchedule />
          </div>
          {state.eventSystem.attacks
            .filter((attack) => attack.status === "active")
            .map((attack) => (
              <div className="g-panel a-active-debug" key={attack.id}>
                <div>
                  <strong>
                    {attack.id} · {locationById(attack.regionId)?.name} ·{" "}
                    {attackTiers[attack.tier].label}
                  </strong>
                  <p>
                    {attack.forced ? "Admin-triggered" : "From season schedule"}{" "}
                    · Stage {attack.stage + 1} · Started on day{" "}
                    {attack.startDay}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={state.busy}
                  onClick={() =>
                    state.runCommand(["adminResolveAttack", attack.id])
                  }
                >
                  {" "}
                  Stop attack without EXP{" "}
                </Button>
              </div>
            ))}
          <div className="a-region-grid">
            {attackProfiles.map((profile) => (
              <article className="c-letter" key={profile.id}>
                <h2>{locationById(profile.id)?.name}</h2>
                <SettlementAttackStatus regionId={profile.id} />
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
