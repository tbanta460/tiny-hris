"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import {
  publishedStories,
  storyCategories,
  type StoryCategory,
} from "@/Data/story";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import "./stories.css";

export default function GuildStoriesContainer({
  category,
}: {
  category?: StoryCategory;
}) {
  const { stories } = useGuildData();
  const selected = storyCategories.find((entry) => entry.id === category);
  const entries = publishedStories.filter(
    (story) => story.category === category,
  );

  return (
    <div className="stories-page">
      {selected ? (
        <Link href="/stories" className="guild-back-link">
          <ArrowLeft size={14} /> Stories
        </Link>
      ) : null}
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">CHRONICLES</span>
          <h1>{selected?.title ?? "Stories"}</h1>
          <p>{selected?.description ?? "Choose a story to read."}</p>
        </div>
      </header>
      {!category ? (
        <div className="stories-categories">
          {storyCategories.map((entry) => (
            <Link
              key={entry.id}
              href={`/stories/${entry.id}`}
              className="stories-category"
            >
              <BookOpen size={24} strokeWidth={1.4} />
              <div>
                <h2>{entry.title}</h2>
                <p>{entry.description}</p>
              </div>
              <ArrowRight size={18} />
            </Link>
          ))}
        </div>
      ) : entries.length ? (
        <div className="stories-list">
          {entries.map((story) => (
            <Link
              key={story.id}
              href={`/stories/${story.id}`}
              className="stories-entry"
            >
              <BookOpen size={23} strokeWidth={1.4} />
              <div>
                <h2>{story.title}</h2>
                <p>{story.description}</p>
                <small>
                  {stories[story.id] ? "Continue reading" : "Not started"}
                </small>
              </div>
              <ArrowRight size={18} />
            </Link>
          ))}
        </div>
      ) : (
        <section className="stories-empty">
          <BookOpen size={28} strokeWidth={1.3} />
          <h2>No stories yet</h2>
          <p>Side stories will appear here when available.</p>
        </section>
      )}
    </div>
  );
}
