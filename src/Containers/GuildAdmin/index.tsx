"use client";
import CalendarControls from "./components/CalendarControls";
import ForestControls from "./components/ForestControls";
import EpidemicControls from "./components/EpidemicControls";
import { Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import SettlementAttackStatus, {
  GuildEventOverview,
} from "@/Components/GuildWorld/AttackStatus";
import { attackProfiles, attackTiers } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import AttackControls from "./components/AttackControls";
import SeasonSchedule from "./components/SeasonSchedule";

export default function GuildAdminContainer() {
  const state = useGuildPrototypeStore();
  return (
    <>
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">MEJA PENGUJIAN VALENWOOD</span>
          <h1>Admin · Uji Event</h1>
          <p>
            Uji serangan monster, kebakaran hutan, migrasi, dan wabah air.
            Jadwal tersimpan tidak berubah ketika halaman dimuat ulang.
          </p>
        </div>
      </header>
      {!state.adminEnabled ? (
        <div className="g-panel">
          <h2>Panel debugging tidak diaktifkan</h2>
          <p>
            Panel tersedia pada server development atau saat
            GUILD_DEBUG_ADMIN=true di server.
          </p>
        </div>
      ) : !state.eventSystem ? (
        <div className="g-panel">
          <p>Gunakan Reset Data untuk memulai mode pengujian baru.</p>
        </div>
      ) : (
        <>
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
                    {attack.forced ? "Dipicu admin" : "Dari jadwal musim"} ·
                    Tahap {attack.stage + 1} · Berawal hari {attack.startDay}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={state.busy}
                  onClick={() =>
                    state.runCommand(["adminResolveAttack", attack.id])
                  }
                >
                  Hentikan serangan tanpa EXP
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
