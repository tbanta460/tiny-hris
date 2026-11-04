import { ArrowRight, BookOpen, Feather, ScrollText } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { priorityLabel, requestPriority } from "@/Data/community";
import { isChapterReady } from "@/Data/story";
import {
  communityAreas,
  readCommunityCases,
  type Area,
} from "./communityCases";

export default function RegionChronicle({
  area,
  onRequest,
}: {
  area: Area | "story";
  onRequest: (id: string) => void;
}) {
  const state = useGuildPrototypeStore();
  const storyTab = area === "story";
  const story = state.requests.find(
    (request) => request.kind === "story" && request.status !== "completed",
  );
  const chronicle = state.reports.filter((report) =>
    storyTab ? !!report.chapterId : report.areas?.includes(area),
  );
  const latest =
    storyTab && story
      ? chronicle.find((entry) => entry.chapterId === story.id)
      : chronicle[0];
  const local = storyTab ? null : readCommunityCases(state)[area];
  const options = state.requests.filter(
    (request) =>
      local?.requestIds.includes(request.id) &&
      (request.status === "open" || request.status === "active"),
  );
  const started = story && state.storyStarted[story.id] !== undefined;
  const ready = story && isChapterReady(state, story.id);
  const arcReports =
    !storyTab && ["food", "safety", "access", "health"].includes(area)
      ? state.reports.filter((entry) => entry.arcId === "western-river")
      : [];
  const arcStage = {
    village: "Serangan di desa",
    gate: "Gerbang terancam",
    recovery: "Pemulihan",
    resolved: "Ancaman reda",
  }[state.westernArc.phase];

  return (
    <section className="c-letter" aria-labelledby="c-letter-title">
      <div className="c-letter-heading">
        <p className="c-kicker">
          <Feather size={15} />{" "}
          {storyTab
            ? "Main Story"
            : `Kronik Wilayah · ${communityAreas[area].label}`}
        </p>
        <h2 id="c-letter-title">
          {storyTab
            ? (story?.title ?? "Kronik kerajaan")
            : (latest?.title ?? communityAreas[area].place)}
        </h2>
        <p>
          {latest
            ? `Hari ${latest.day} · Kabar terakhir`
            : storyTab
              ? "Bab kerajaan · Tanpa tenggat"
              : "Belum ada kabar"}
        </p>
      </div>
      {local ? (
        <div className="c-letter-status">
          <strong data-priority={local.priority ?? 0}>{local.trend}</strong>
          <span>Kondisi saat ini · {local.condition}</span>
        </div>
      ) : null}
      <p className="c-narrative">
        {latest?.body ??
          story?.description ??
          "Kabar berikutnya akan tiba melalui surat guild."}
      </p>

      {storyTab && story ? (
        <div className="c-case-actions">
          {!started ? (
            <button
              type="button"
              disabled={state.busy}
              onClick={() => state.startChapter(story.id)}
            >
              Mulai Bab <ArrowRight size={16} />
            </button>
          ) : ready ? (
            <button type="button" onClick={() => onRequest(story.id)}>
              {story.status === "active"
                ? "Lihat penugasan bab"
                : "Susun tim untuk bab ini"}{" "}
              <ArrowRight size={16} />
            </button>
          ) : (
            <p>Bab dimulai. Kabar pertama tiba setelah Lanjut Hari.</p>
          )}
        </div>
      ) : null}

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
                        : `${priority ? priorityLabel[priority] + " · " : ""}Rank ${request.rank}`}
                    </small>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </details>
      ) : null}
      {arcReports.length ? (
        <details className="c-fold">
          <summary>
            <BookOpen size={15} /> Arc Sungai Barat · {arcStage}
          </summary>
          <ol className="c-arc-entries">
            {arcReports.map((entry) => (
              <li key={entry.id}>
                <small>Hari {entry.day}</small>
                <strong>{entry.title}</strong>
                <p>{entry.body}</p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      {chronicle.some((entry) => entry.id !== latest?.id) ? (
        <details className="c-fold">
          <summary>
            <BookOpen size={15} /> Kabar sebelumnya
          </summary>
          <ol className="c-arc-entries">
            {chronicle
              .filter((entry) => entry.id !== latest?.id)
              .map((entry) => (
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
