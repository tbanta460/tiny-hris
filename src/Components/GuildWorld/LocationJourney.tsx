"use client";
import { useState } from "react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { locationById, worldLocations } from "@/Data/world";
import { formatTravelDays, GUILD_ORIGIN, requestTravel } from "@/Data/travel";

export default function LocationJourney({
  destination,
}: {
  destination: string;
}) {
  const [origin, setOrigin] = useState(GUILD_ORIGIN);
  const [workDays, setWorkDays] = useState(1);
  const discovered = useGuildData((state) => state.world.discovered);
  const known = Object.keys(discovered);
  const journey = requestTravel(
    { locationId: destination, workDays },
    known,
    origin,
  );
  return (
    <section className="w-journey" aria-label="Assignment estimate">
      <h3>Assignment estimate</h3>
      {journey ? (
        <div className="w-journey-estimate">
          <span>
            {locationById(origin)?.name} → {locationById(destination)?.name}
          </span>
          <strong>{formatTravelDays(journey.durationDays)}</strong>
        </div>
      ) : (
        <p>This route is not yet known.</p>
      )}
      <details>
        <summary>Adjust journey</summary>
        <label htmlFor={`journey-origin-${destination}`}>Depart from</label>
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
          {" "}
          Work time at destination{" "}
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
