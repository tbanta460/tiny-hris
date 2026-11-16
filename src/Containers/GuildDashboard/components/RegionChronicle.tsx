import { ArrowRight, BookOpen, Feather, ScrollText } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { priorityLabel, requestPriority } from "@/Data/community";
import { regionalScores } from "@/Data/world";
import {
  communityAreas,
  readCommunityCases,
  type Area,
} from "./communityCases";

export default function RegionChronicle({
  area,
  onRequest,
}: {
  area: Area;
  onRequest: (id: string) => void;
}) {
  const state = useGuildPrototypeStore();
  const chronicle = state.reports.filter(
    (report) =>
      !report.chapterId &&
      report.areas?.includes(area) &&
      (!state.eventSystem ||
        report.eventId ||
        report.id.startsWith("food-") ||
        report.id.startsWith("recovery-")),
  );
  const latest = chronicle[0];
  const local = readCommunityCases(state)[area];
  const value = regionalScores(state)[area];
  const options = state.requests.filter((request) => {
    const linked = request.resolveIncidentIds?.some((id) => {
      const incident = state.world.incidents.find((entry) => entry.id === id);
      return (
        incident &&
        (area === "health" ||
          (incident.kind === "assault" &&
            ["safety", "access", "livelihood"].includes(area)) ||
          (incident.kind === "poison" && area === "food"))
      );
    });
    return (
      ((state.eventSystem &&
        request.eventAction &&
        (request.eventAction === "hunt"
          ? ["safety", "food", "access", "livelihood"].includes(area)
          : ["food", "access"].includes(area))) ||
        local.requestIds.includes(request.id) ||
        linked ||
        (request.remainsId && area === "health")) &&
      (request.status === "open" || request.status === "active")
    );
  });
  const events =
    !state.eventSystem && ["food", "safety", "access", "health"].includes(area)
      ? state.reports.filter((entry) => entry.arcId === "western-river")
      : [];
  const stage = {
    village: "Serangan di desa",
    gate: "Gerbang terancam",
    recovery: "Pemulihan",
    resolved: "Ancaman reda",
  }[state.westernArc.phase];
  return (
    <section className="c-letter" aria-labelledby="c-letter-title">
      <div className="c-letter-heading">
        <p className="c-kicker">
          <Feather size={15} /> Kronik Wilayah · {communityAreas[area].label}
        </p>
        <h2 id="c-letter-title">
          {latest?.title ?? communityAreas[area].place}
        </h2>
        <p>
          {latest
            ? "Hari " + latest.day + " · Kabar terakhir"
            : "Belum ada kabar"}
        </p>
      </div>
      <div className="c-letter-status">
        <strong>
          {value < 50
            ? "Perlu bantuan"
            : value < 75
              ? "Terganggu"
              : "Terkendali"}
        </strong>
        <span>
          Valenwood {value}/100 · {local.condition}
        </span>
      </div>
      <p className="c-narrative">
        {latest?.body ?? "Kabar berikutnya akan tiba melalui surat guild."}
      </p>
      {options.length ? (
        <details className="c-fold">
          <summary>
            <ScrollText size={15} /> {options.length} permintaan terkait
          </summary>
          <div className="c-case-actions">
            {options.map((request) => {
              const priority = requestPriority(request, state);
              return (
                <button
                  key={request.id}
                  type="button"
                  onClick={() => onRequest(request.id)}
                >
                  <span>
                    {request.title}
                    <small>
                      {request.status === "active"
                        ? "Dalam penugasan"
                        : (priority ? priorityLabel[priority] + " · " : "") +
                          "Rank " +
                          request.rank}
                    </small>
                  </span>
                  <ArrowRight size={16} />
                </button>
              );
            })}
          </div>
        </details>
      ) : null}
      {events.length ? (
        <details className="c-fold">
          <summary>
            <BookOpen size={15} /> Event Serbuan Barat · {stage}
          </summary>
          <ol className="c-arc-entries">
            {events.map((entry) => (
              <li key={entry.id}>
                <small>Hari {entry.day}</small>
                <strong>{entry.title}</strong>
                <p>{entry.body}</p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      {chronicle.length > 1 ? (
        <details className="c-fold">
          <summary>
            <BookOpen size={15} /> Kabar sebelumnya
          </summary>
          <ol className="c-arc-entries">
            {chronicle.slice(1).map((entry) => (
              <li key={entry.id}>
                <small>Hari {entry.day}</small>
                <strong>{entry.title}</strong>
                <p>{entry.body}</p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </section>
  );
}
