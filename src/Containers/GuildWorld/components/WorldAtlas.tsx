import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import WorldMap from "@/Components/GuildWorld/WorldMap";
import RegionSummary from "@/Components/GuildWorld/RegionSummary";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  locationKinds,
  needKeys,
  needLabels,
  worldLocations,
} from "@/Data/world";
import type { CommunityArea } from "@/Types/guild";

export default function WorldAtlas() {
  const router = useRouter();
  const discovered = useGuildPrototypeStore((state) => state.world.discovered);
  const [metric, setMetric] = useState<CommunityArea>("safety");
  const known = worldLocations.filter(
    (place) => discovered[place.id] !== undefined,
  );
  const openLocation = (id: string) => router.push(`/world/${id}`);
  return (
    <>
      <div className="world-index-grid">
        <div className="g-panel world-map-panel">
          <WorldMap selected={null} onSelect={openLocation} />
        </div>
        <nav className="world-index-list" aria-label="Lokasi yang dikenal">
          {known.map((place) => (
            <Link key={place.id} href={`/world/${place.id}`}>
              <span>
                {place.name}
                <small>{locationKinds[place.kind]}</small>
              </span>
              <ChevronRight size={15} />
            </Link>
          ))}
        </nav>
      </div>
      <details className="world-needs-fold">
        <summary>Kondisi masyarakat per wilayah</summary>
        <select
          aria-label="Bidang kebutuhan"
          value={metric}
          onChange={(event) => setMetric(event.target.value as CommunityArea)}
        >
          {needKeys.map((key) => (
            <option key={key} value={key}>
              {needLabels[key]}
            </option>
          ))}
        </select>
        <RegionSummary metric={metric} onSelect={openLocation} />
      </details>
    </>
  );
}
