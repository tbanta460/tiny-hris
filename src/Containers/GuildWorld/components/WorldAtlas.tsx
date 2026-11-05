import { useState } from "react";
import WorldMap from "@/Components/GuildWorld/WorldMap";
import LocationDossier from "@/Components/GuildWorld/LocationDossier";
import RegionSummary from "@/Components/GuildWorld/RegionSummary";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  locationKinds,
  needKeys,
  needLabels,
  regionalScores,
  worldLocations,
} from "@/Data/world";
import type { CommunityArea } from "@/Types/guild";

export default function WorldAtlas({
  onRequest,
}: {
  onRequest: (id: string) => void;
}) {
  const state = useGuildPrototypeStore();
  const [location, setLocation] = useState("aurelia");
  const [metric, setMetric] = useState<CommunityArea>("safety");
  const summary = regionalScores(state);
  const known = worldLocations.filter(
    (place) => state.world.discovered[place.id] !== undefined,
  );
  return (
    <>
      <div className="w-overview" aria-label="Kondisi gabungan Valenwood">
        {needKeys.map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={metric === key}
            onClick={() => setMetric(key)}
          >
            <span>{needLabels[key]}</span>
            <strong>
              {summary[key]}
              <small>/100</small>
            </strong>
          </button>
        ))}
      </div>
      <div className="w-atlas-layout">
        <div className="w-atlas-left">
          <div className="g-panel w-map-frame">
            <WorldMap selected={location} onSelect={setLocation} />
          </div>
          <div className="g-panel w-location-index">
            <h2>Tempat yang dikenal</h2>
            <div className="w-location-buttons">
              {known.map((place) => (
                <button
                  type="button"
                  key={place.id}
                  aria-pressed={location === place.id}
                  onClick={() => setLocation(place.id)}
                >
                  <strong>{place.name}</strong>
                  <small>{locationKinds[place.kind]}</small>
                </button>
              ))}
            </div>
            <p>
              Jalur baru akan ditambahkan ke peta setelah chapter cerita yang
              terkait selesai. Permukiman baru dapat ditinjau sebelum dimasukkan
              ke layanan guild.
            </p>
          </div>
          <RegionSummary metric={metric} onSelect={setLocation} />
        </div>
        <LocationDossier key={location} id={location} onRequest={onRequest} />
      </div>
    </>
  );
}
