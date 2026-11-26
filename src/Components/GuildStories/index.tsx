"use client";
import { ArrowRight, BookOpen } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { storySummaries } from "@/Data/story";
import type { StoryId } from "@/Types/guild";

export function StoryPanel({ id }: { id: Exclude<StoryId, "cael"> }) {
  const state = useGuildData();
  const definition = storySummaries[id];
  const progress = state.stories[id];
  const chapters = state.reports.filter((entry) => entry.storyId === id);
  const current = chapters[0];
  if (state.eventSystem)
    return (
      <section className="g-panel">
        <p>
          {" "}
          Demo stories are disabled while monster attack events are being
          tested.{" "}
        </p>
      </section>
    );
  return (
    <section className="c-letter g-story-reader" aria-label={definition.kind}>
      <div className="c-letter-heading">
        <p className="c-kicker">
          <BookOpen size={15} /> {definition.kind} · {definition.arc}
        </p>
        <h2>{definition.title}</h2>
        <p>
          {definition.book}
          {progress
            ? ` · Chapter ${progress.chapter + 1} / ${definition.chapters}`
            : ""}
        </p>
      </div>
      {current ? (
        <div className="c-narrative">
          <strong>{current.title}</strong>
          <p className="g-story-date">Read on day {current.day}</p>
          <p>{current.body}</p>
        </div>
      ) : (
        <p className="c-narrative">
          {id === "main"
            ? "A royal envoy awaits the guildmaster’s decision to open the Northern Seal story."
            : "Rowan would like to share the story of his badge."}
        </p>
      )}
      <div className="c-case-actions">
        {!progress ? (
          <button
            type="button"
            disabled={state.busy}
            onClick={() => state.playStory(id)}
          >
            Play {definition.kind} <ArrowRight size={16} />
          </button>
        ) : !progress.complete ? (
          <button
            type="button"
            disabled={state.busy}
            onClick={() => state.nextStory(id)}
          >
            {" "}
            Next Chapter {progress.chapter + 2} <ArrowRight size={16} />
          </button>
        ) : (
          <p>Book complete · Previous chapters are recorded below.</p>
        )}
      </div>
      <p className="g-story-hint">
        {" "}
        Next Chapter advances the story. Next Day processes assignments,
        recovery, and ongoing events.{" "}
      </p>
      {chapters.length > 1 ? (
        <details className="c-fold">
          <summary>
            <BookOpen size={15} /> Previous chapters{" "}
          </summary>
          <ol className="c-arc-entries">
            {[...chapters].reverse().map((entry) => (
              <li key={entry.id}>
                <small>Day {entry.day}</small>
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

export default function StoryShelf() {
  const eventSystem = useGuildData((state) => state.eventSystem);
  if (eventSystem) return null;
  return (
    <div className="g-story-shelf">
      <StoryPanel id="main" />
      <StoryPanel id="rowan" />
    </div>
  );
}
