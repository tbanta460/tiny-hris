"use client";
import Link from "next/link";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { epidemicLabel } from "@/Data/epidemic";

export default function EpidemicStatus({ regionId }: { regionId: string }) {
  const state = useGuildData();
  const outbreaks =
    state.epidemics?.outbreaks.filter(
      (item) => item.regionId === regionId && item.status !== "resolved",
    ) ?? [];
  const bodies = state.world.remains.filter(
    (item) =>
      item.locationId === regionId &&
      item.waterRiskDay !== undefined &&
      item.handledDay === undefined,
  );
  if (!outbreaks.length && !bodies.length) return null;
  return (
    <section className="epidemic-notice" aria-label="Regional health report">
      {outbreaks.map((item) => {
        const count = state.requests.filter(
          (job) =>
            job.epidemicId === item.id &&
            ["open", "active"].includes(job.status),
        ).length;
        return (
          <div key={item.id}>
            <h3>{epidemicLabel(item)}</h3>
            <p>
              {!item.identified
                ? "The source of the illness is being investigated."
                : item.contamination > 0
                  ? "The water source is still contaminated."
                  : "The water source is safe again."}{" "}
              {item.illness > 0
                ? item.careUntil >= state.day
                  ? "Residents are receiving treatment."
                  : "Residents need medical assistance."
                : ""}
            </p>
            {item.waterUntil >= state.day ? (
              <p>Clean water is available until day {item.waterUntil}.</p>
            ) : null}
            <Link href={`/requests?event=${item.id}`}>
              {" "}
              View related requests ({count}) →
            </Link>
          </div>
        );
      })}
      {!outbreaks.length && bodies.length ? (
        <div>
          <h3>Remains need cleanup</h3>
          <p>
            {" "}
            Officials warn of water contamination. A cleanup request is
            available.{" "}
          </p>
          <Link
            href={`/requests?request=${encodeURIComponent(state.requests.find((job) => job.remainsId === bodies[0].id && ["open", "active"].includes(job.status))?.id ?? "")}`}
          >
            {" "}
            Open cleanup requests →{" "}
          </Link>
        </div>
      ) : null}
    </section>
  );
}
