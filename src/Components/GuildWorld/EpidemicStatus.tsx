"use client";
import Link from "next/link";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { epidemicLabel } from "@/Data/epidemic";

export default function EpidemicStatus({ regionId }: { regionId: string }) {
  const state = useGuildPrototypeStore();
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
    <section className="epidemic-notice" aria-label="Kabar kesehatan wilayah">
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
                ? "Penyebab penyakit sedang ditelusuri."
                : item.contamination > 0
                  ? "Sumber air masih tercemar."
                  : "Sumber air kembali aman."}{" "}
              {item.illness > 0
                ? item.careUntil >= state.day
                  ? "Perawatan warga sedang berlangsung."
                  : "Warga membutuhkan bantuan perawatan."
                : ""}
            </p>
            {item.waterUntil >= state.day ? (
              <p>Air bersih tersedia hingga hari {item.waterUntil}.</p>
            ) : null}
            <Link href={`/requests?event=${item.id}`}>
              Lihat permintaan terkait ({count}) →
            </Link>
          </div>
        );
      })}
      {!outbreaks.length && bodies.length ? (
        <div>
          <h3>Bangkai perlu ditangani</h3>
          <p>
            Petugas memperingatkan risiko pencemaran air. Permintaan pembersihan
            sudah tersedia.
          </p>
          <Link
            href={`/requests?request=${encodeURIComponent(state.requests.find((job) => job.remainsId === bodies[0].id && ["open", "active"].includes(job.status))?.id ?? "")}`}
          >
            Buka permintaan pembersihan →
          </Link>
        </div>
      ) : null}
    </section>
  );
}
