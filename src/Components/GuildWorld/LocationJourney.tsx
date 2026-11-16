"use client";
import { useState } from "react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { locationById, worldLocations } from "@/Data/world";
import { formatTravelDays, GUILD_ORIGIN, requestTravel } from "@/Data/travel";

export default function LocationJourney({
  destination,
}: {
  destination: string;
}) {
  const [origin, setOrigin] = useState(GUILD_ORIGIN);
  const [workDays, setWorkDays] = useState(1);
  const discovered = useGuildPrototypeStore((state) => state.world.discovered);
  const known = Object.keys(discovered);
  const journey = requestTravel(
    { locationId: destination, workDays },
    known,
    origin,
  );
  return (
    <section className="w-journey" aria-label="Estimasi penugasan">
      <h3>Estimasi penugasan</h3>
      {journey ? (
        <div className="w-journey-estimate">
          <span>
            {locationById(origin)?.name} → {locationById(destination)?.name}
          </span>
          <strong>{formatTravelDays(journey.durationDays)}</strong>
        </div>
      ) : (
        <p>Jalur belum dikenal.</p>
      )}
      <details>
        <summary>Sesuaikan perjalanan</summary>
        <label htmlFor={`journey-origin-${destination}`}>Berangkat dari</label>
        <select
          id={`journey-origin-${destination}`}
          value={origin}
          onChange={(event) => setOrigin(event.target.value)}
        >
          {worldLocations
            .filter((place) => place.population && known.includes(place.id))
            .map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
        </select>
        <label htmlFor={`journey-work-${destination}`}>
          Waktu bertugas di lokasi
        </label>
        <select
          id={`journey-work-${destination}`}
          value={workDays}
          onChange={(event) => setWorkDays(Number(event.target.value))}
        >
          {Array.from({ length: 31 }, (_, day) => (
            <option key={day} value={day}>
              {formatTravelDays(day)}
            </option>
          ))}
        </select>
        {journey ? (
          <p>
            {journey.path.map((id) => locationById(id)?.name).join(" → ")} ·{" "}
            {journey.distanceKm} km
          </p>
        ) : null}
      </details>
    </section>
  );
}
