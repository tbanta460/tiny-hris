"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ChevronRight } from "lucide-react";
import WorldMap from "@/Components/GuildWorld/WorldMap";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { worldLocations } from "@/Data/world";
import CommunityOverview from "./CommunityOverview";
import GuildDispatches from "./GuildDispatches";
import GuildOperations from "./GuildOperations";
import GuildActivity from "./GuildActivity";

export default function GuildHome() {
  const state = useGuildData();
  const router = useRouter();
  const settlements = worldLocations.filter(
    (place) =>
      ["capital", "village"].includes(place.kind) &&
      state.world.discovered[place.id] !== undefined,
  );
  return (
    <div className="guild-home">
      <header className="desk-heading">
        <h1>Guild Home</h1>
      </header>
      <GuildDispatches />
      <div className="desk-business">
        <GuildOperations />
        <GuildActivity />
      </div>
      <section className="desk-region" aria-labelledby="region-title">
        <h2 id="region-title">Region</h2>
        <div className="desk-region-layout">
          <div className="desk-map-scroll">
            <WorldMap
              selected={null}
              onSelect={(id) => router.push(`/world/${id}`)}
            />
          </div>
          <aside className="desk-welfare" aria-label="Regional conditions">
            <div className="desk-trust">
              <h3>Public Trust</h3>
              <strong>
                {Math.round(state.publicTrust)}
                <small>/100</small>
              </strong>
            </div>
            <CommunityOverview />
          </aside>
        </div>
        <div className="desk-settlements">
          {settlements.map((place) => (
            <Link key={place.id} href={`/world/${place.id}`}>
              <Building2 size={23} strokeWidth={1.5} />
              <span>
                <strong>{place.name}</strong>
                <small>{place.role}</small>
              </span>
              <ChevronRight size={17} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
