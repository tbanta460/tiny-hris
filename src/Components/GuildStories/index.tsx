"use client";
import { ArrowRight, BookOpen } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { storySummaries } from "@/Data/story";
import type { StoryId } from "@/Types/guild";

export function StoryPanel({ id }: { id: StoryId }) {
  const state = useGuildPrototypeStore();
  const definition = storySummaries[id];
  const progress = state.stories[id];
  const chapters = state.reports.filter((entry) => entry.storyId === id);
  const current = chapters[0];
  if (state.eventSystem)
    return (
      <section className="g-panel">
        <p>
          Cerita demo dinonaktifkan selama pengujian event serangan monster.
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
          <p className="g-story-date">Dibaca pada hari {current.day}</p>
          <p>{current.body}</p>
        </div>
      ) : (
        <p className="c-narrative">
          {id === "main"
            ? "Utusan kerajaan menunggu keputusan guildmaster untuk membuka kisah Segel Utara."
            : "Rowan ingin menceritakan lencana yang selalu ia bawa."}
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
            Lanjut Chapter {progress.chapter + 2} <ArrowRight size={16} />
          </button>
        ) : (
          <p>Bab selesai · Catatan chapter tersimpan di bawah.</p>
        )}
      </div>
      <p className="g-story-hint">
        Lanjut Chapter menjalankan cerita. Lanjut Hari memproses penugasan,
        pemulihan, dan perkembangan event.
      </p>
      {chapters.length > 1 ? (
        <details className="c-fold">
          <summary>
            <BookOpen size={15} /> Chapter sebelumnya
          </summary>
          <ol className="c-arc-entries">
            {[...chapters].reverse().map((entry) => (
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

export default function StoryShelf() {
  const eventSystem = useGuildPrototypeStore((state) => state.eventSystem);
  if (eventSystem) return null;
  return (
    <div className="g-story-shelf">
      <StoryPanel id="main" />
      <StoryPanel id="rowan" />
    </div>
  );
}
