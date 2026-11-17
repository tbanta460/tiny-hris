"use client";
import { useState } from "react";
import {
  Castle,
  House,
  Landmark,
  MapPin,
  Shield,
  Sprout,
  Warehouse,
  Wheat,
  X,
  Droplets,
} from "lucide-react";
import type { WorldLocation } from "@/Data/world";
import { siteKey } from "@/Data/monsterAttack";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import MapArtwork from "./MapArtwork";
import { sitePositions } from "./regionMapData";

function siteIcon(id: string) {
  if (/fields|gardens/.test(id)) return Wheat;
  if (/granary|storehouse/.test(id)) return Warehouse;
  if (/well|water/.test(id)) return Droplets;
  if (/gate|watchpost/.test(id)) return Shield;
  if (/palace/.test(id)) return Castle;
  if (/academy|archives|guildhall/.test(id)) return Landmark;
  return House;
}

export default function RegionMap({ place }: { place: WorldLocation }) {
  const [selected, setSelected] = useState<string | null>(null);
  const conditions = useGuildPrototypeStore(
    (state) => state.eventSystem?.sites,
  );
  const sites = place.sites.length
    ? place.sites
    : [{ id: place.id, name: place.name, purpose: place.role }];
  const active = sites.find((site) => site.id === selected);
  const activeCondition = active && conditions?.[siteKey(place.id, active.id)];
  return (
    <section className="region-map" aria-label={`Peta ${place.name}`}>
      <div className="region-map-scroll">
        <div className="region-map-canvas">
          <MapArtwork place={place} />
          {sites.map((site, index) => {
            const position =
              sitePositions[place.id]?.[site.id] ??
              (sites.length === 1
                ? [50, 48]
                : [22 + (index % 3) * 28, 24 + Math.floor(index / 3) * 25]);
            const condition = conditions?.[siteKey(place.id, site.id)];
            const status = condition?.occupiedBy
              ? "Dikuasai monster"
              : condition?.damage
                ? "Dalam pemulihan"
                : "";
            const Icon = place.sites.length
              ? siteIcon(site.id)
              : place.kind === "forest"
                ? Sprout
                : MapPin;
            return (
              <button
                type="button"
                key={site.id}
                className={`region-map-pin${condition?.occupiedBy ? " is-occupied" : condition?.damage ? " is-damaged" : ""}`}
                style={{ left: `${position[0]}%`, top: `${position[1]}%` }}
                aria-label={`${site.name}${status ? ` · ${status}` : ""}`}
                aria-pressed={selected === site.id}
                onClick={() =>
                  setSelected(selected === site.id ? null : site.id)
                }
              >
                <span>
                  <Icon size={17} aria-hidden="true" />
                </span>
                <strong>{site.name}</strong>
              </button>
            );
          })}
          <span className="region-map-caption">{place.name} · Valenwood</span>
        </div>
      </div>
      {active ? (
        <div className="region-site-detail" role="status">
          <div>
            <strong>{active.name}</strong>
            <p>{active.purpose}</p>
            {activeCondition?.occupiedBy ? (
              <small>
                Dikuasai monster · Kerusakan {activeCondition.damage}%
              </small>
            ) : activeCondition?.damage ? (
              <small>
                Dalam pemulihan · Kerusakan {activeCondition.damage}%
              </small>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Tutup detail tempat"
            onClick={() => setSelected(null)}
          >
            <X size={16} />
          </button>
        </div>
      ) : null}
    </section>
  );
}
