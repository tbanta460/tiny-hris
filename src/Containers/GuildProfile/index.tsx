"use client";
import { useState } from "react";
import {
  Coins,
  UsersRound,
  ShieldCheck,
  Handshake,
  Feather,
} from "lucide-react";
import { Badge, Button, GuildEmblem, Panel } from "@/Components/GuildUI";
import { dailyUpkeep, formatMoney } from "@/Data/guildPrototype";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import GuildFacilities from "./components/GuildFacilities";

export default function GuildProfileContainer() {
  const state = useGuildData();
  const [name, setName] = useState("");
  return (
    <>
      <section className="g-guild-banner">
        <GuildEmblem />
        <div>
          <span className="g-eyebrow">ADVENTURERS’ GUILD · VALENWOOD</span>
          <h1>{state.guildName}</h1>
          <p> A home for adventurers, and hope for those in need. </p>
        </div>
        <Badge tone="green">Silver Rank · II</Badge>
      </section>
      <div className="g-stat-grid">
        {[
          {
            label: "Guild funds",
            value: formatMoney(state.gold),
            unit: "",
            icon: Coins,
          },
          {
            label: "Registered members",
            value: state.members.filter((entry) => entry.status !== "dead")
              .length,
            unit: `/ ${state.capacity}`,
            icon: UsersRound,
          },
          {
            label: "Public trust",
            value: state.publicTrust,
            unit: "/ 100",
            icon: ShieldCheck,
          },
          {
            label: "Partner institutions",
            value: state.institutions.filter(
              (institution) => institution.partnership,
            ).length,
            unit: "partnerships",
            icon: Handshake,
          },
        ].map(({ label, value, unit, icon: Icon }) => (
          <article className="g-stat" key={label}>
            <span className="g-stat-icon">
              <Icon size={16} />
            </span>
            <span className="g-stat-label">{label}</span>
            <div className="g-stat-value">
              {value}
              <small>{unit}</small>
            </div>
          </article>
        ))}
      </div>
      <div className="g-dashboard-grid">
        <div className="g-stack">
          <GuildFacilities />
          <Panel title="A name they will remember" eyebrow="GUILD IDENTITY">
            <div className="g-inline-input">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={30}
                placeholder={state.guildName}
                aria-label="New guild name"
              />
              <Button
                disabled={!name.trim() || state.busy}
                onClick={async () => {
                  if (await state.rename(name)) setName("");
                }}
              >
                <Feather size={14} /> Save name{" "}
              </Button>
            </div>
          </Panel>
        </div>
        <div className="g-stack">
          <Panel title="Daily upkeep">
            <div className="g-bio">
              <p> Each member needs food, accommodation, and basic support. </p>
              <div className="g-summary-row">
                <span>
                  {
                    state.members.filter((entry) => entry.status !== "dead")
                      .length
                  }{" "}
                  members × 18 silver{" "}
                </span>
                <strong>{formatMoney(dailyUpkeep(state))} / day</strong>
              </div>
              <p style={{ marginTop: 15 }}>
                {" "}
                Costs are processed when the day advances. Education, treatment,
                and expedition preparation are charged separately.{" "}
              </p>
            </div>
          </Panel>
          <div className="g-world-card">
            <span className="g-eyebrow">OUR PROMISE</span>
            <h3>Return together.</h3>
            <p>
              {" "}
              A good guild develops its members while keeping them healthy,
              supported, and hopeful about their future.{" "}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
