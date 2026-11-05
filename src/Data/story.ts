import type { GuildState } from "@/Types/guild";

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
