"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import type { StoryId } from "@/Types/guild";
import type { StoryCategory } from "@/Data/story";
import "../stories.css";

type ReadableStory = {
  id: StoryId;
  category: StoryCategory;
  title: string;
  description: string;
  language: string;
  chapters: readonly { title: string; paragraphs: readonly string[] }[];
};

export default function StoryReader({ story }: { story: ReadableStory }) {
  const state = useGuildData();
  const opened = state.stories[story.id]?.chapter ?? -1;
  const [selection, setSelection] = useState<number | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const current = Math.max(
    0,
    Math.min(selection ?? opened, opened, story.chapters.length - 1),
  );
  const chapter = story.chapters[current];
  const categoryTitle =
    story.category === "main" ? "Main Story" : "Side Stories";

  const openNext = async () => {
    const ok = await (opened < 0
      ? state.playStory(story.id)
      : state.nextStory(story.id));
    if (ok) {
      setSelection(null);
      // The server owns progress; chapter selection and rereading stay local.
      titleRef.current?.focus();
      titleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="stories-page story-reader-page">
      <Link href={`/stories/${story.category}`} className="guild-back-link">
        <ArrowLeft size={14} /> {categoryTitle}
      </Link>
      <header className="story-heading story-book-heading">
        <span className="story-book-seal" aria-hidden="true">
          <BookOpen size={23} strokeWidth={1.5} />
        </span>
        <h1>{story.title}</h1>
      </header>
      {opened < 0 ? (
        <section className="story-intro">
          <span className="game-reader-chapter">
            Chapter 1 of {story.chapters.length}
          </span>
          <h2>{story.chapters[0].title}</h2>
          <p>{story.description}</p>
          <Button disabled={state.busy} onClick={openNext}>
            Start reading <ArrowRight size={14} />
          </Button>
        </section>
      ) : (
        <>
          <nav className="story-chapter-nav" aria-label="Chapters">
            {story.chapters.map((entry, index) =>
              index <= opened ? (
                <button
                  key={index}
                  type="button"
                  aria-current={index === current ? "page" : undefined}
                  onClick={() => {
                    setSelection(index);
                    titleRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {entry.title}
                </button>
              ) : null,
            )}
          </nav>
          <article
            className="story-paper"
            lang={story.language}
            aria-labelledby="chapter-title"
          >
            <div className="story-paper-heading">
              <h2 id="chapter-title" ref={titleRef} tabIndex={-1}>
                {chapter.title}
              </h2>
              <span
                className="story-chapter-count"
                aria-label={`Chapter ${current + 1} of ${story.chapters.length}`}
              >
                {String(current + 1).padStart(2, "0")}
                <span aria-hidden="true">
                  {" "}
                  / {String(story.chapters.length).padStart(2, "0")}
                </span>
              </span>
            </div>
            <div className="story-prose">
              {chapter.paragraphs.map((paragraph, index) => (
                <p key={`${current}-${index}`}>{paragraph}</p>
              ))}
            </div>
            <footer className="story-paper-footer">
              <p>
                {current === story.chapters.length - 1
                  ? "You have reached the latest chapter."
                  : `End of ${chapter.title}`}
              </p>
            </footer>
          </article>
          <div className="story-reader-actions">
            <Link href={`/stories/${story.category}`}>
              <ArrowLeft size={14} /> {categoryTitle}
            </Link>
            {opened + 1 < story.chapters.length ? (
              <Button disabled={state.busy} onClick={openNext}>
                Next chapter <ArrowRight size={14} />
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
