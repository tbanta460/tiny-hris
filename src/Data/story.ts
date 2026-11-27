import type { GuildState } from "@/Types/guild";

export type StoryCategory = "main" | "side";
export const storyCategories = [
  {
    id: "main",
    title: "Main Story",
    description: "Follow the main narrative.",
  },
  {
    id: "side",
    title: "Side Stories",
    description: "Discover other lives and stories.",
  },
] as const;

// Published stories only. Legacy demo chapters remain in older saves.
export const publishedStories = [
  {
    id: "cael",
    category: "main",
    title: "Coins of Freedom",
    description: "A first step toward freedom.",
    language: "en",
  },
] as const;

export function isStoryId(id: string): id is import("@/Types/guild").StoryId {
  return id === "main" || id === "rowan" || id === "cael";
}

export const storySummaries = {
  main: {
    title: "Jejak Segel Utara",
    arc: "Arc I · Bayang di Valenwood",
    book: "Bab I · Surat dari Utara",
    chapters: 4,
    kind: "Main Story",
  },
  rowan: {
    title: "Lencana Sang Pelindung",
    arc: "Kisah Rowan Ashford",
    book: "Bab I · Janji Seorang Penjaga",
    chapters: 3,
    kind: "Side Story",
  },
};

export function isChapterReady(
  state: Pick<GuildState, "day" | "storyStarted">,
  id: string,
) {
  const started = state.storyStarted[id];
  return started !== undefined && state.day > started;
}
