"use client";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  localScores,
  needLabels,
  regionalScores,
  worldLocations,
} from "@/Data/world";
import type { CommunityArea } from "@/Types/guild";

export default function RegionSummary({
  metric,
  onSelect,
}: {
  metric: CommunityArea;
  onSelect: (id: string) => void;
}) {
  const state = useGuildPrototypeStore();
  const locations = worldLocations.filter(
    (entry) => entry.weights && state.world.serviceAreas.includes(entry.id),
  );
  const totalWeight = locations.reduce(
    (sum, entry) => sum + entry.weights![metric],
    0,
  );
  return (
    <div
      className="w-region-summary"
      aria-label={"Rincian " + needLabels[metric]}
    >
      <div className="w-summary-heading">
        <strong>{needLabels[metric]} Valenwood</strong>
        <span>{regionalScores(state)[metric]}/100</span>
      </div>
      {locations.map((place) => {
        const value = localScores(state, place.id)![metric];
        return (
          <button
            type="button"
            key={place.id}
            onClick={() => onSelect(place.id)}
          >
            <span>
              {place.name}
              <small>
                {value < 50
                  ? "Perlu bantuan"
                  : value < 75
                    ? "Terganggu"
                    : "Terkendali"}
              </small>
            </span>
            <span>
              {value}/100
              <small>
                Bobot{" "}
                {Math.round((place.weights![metric] / totalWeight) * 1000) / 10}
                %
              </small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
