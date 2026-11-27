"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { localScores, locationById, locationKinds } from "@/Data/world";
import CommunityIndicators from "@/Components/GuildWorld/CommunityIndicators";
import { SettlementSupplies } from "@/Components/GuildWorld/AttackStatus";
import RegionMap from "./components/RegionMap";
import "./location.css";
import LocationDossier from "@/Components/GuildWorld/LocationDossier";
import DispatchDrawer from "@/Containers/GuildRequests/components/DispatchDrawer";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";

export default function GuildLocationContainer({
  locationId,
}: {
  locationId: string;
}) {
  const state = useGuildData();
  const place = locationById(locationId);
  const known = state.world.discovered[locationId] !== undefined;
  const scores = localScores(state, locationId);
  const [request, setRequest] = useState<string | null>(null);
  return (
    <div className="guild-location-page">
      <Link href="/dashboard#region-map" className="guild-back-link">
        <ArrowLeft size={14} /> World Map{" "}
      </Link>
      {known && place ? (
        <>
          <header className="region-heading">
            <span>{locationKinds[place.kind]} · Valenwood</span>
            <h1>{place.name}</h1>
            <p>{place.role}</p>
          </header>
          <div className="game-region-layout">
            <RegionMap key={locationId} place={place} />
            <aside
              className="game-region-conditions"
              aria-label={`${place.name} conditions`}
            >
              {scores ? (
                <CommunityIndicators
                  scores={scores}
                  title="Community conditions"
                />
              ) : null}
              <SettlementSupplies regionId={locationId} />
            </aside>
          </div>
          <LocationDossier
            id={locationId}
            onRequest={setRequest}
            showOverview={false}
            presentation="page"
          />
        </>
      ) : (
        <div className="g-panel">
          <h1>Undiscovered location</h1>
          <p>The route to this location is not yet open.</p>
        </div>
      )}
      {request ? (
        <DispatchDrawer requestId={request} onClose={() => setRequest(null)} />
      ) : null}
    </div>
  );
}
