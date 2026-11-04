import type { GuildState } from "@/Types/guild";

export function isChapterReady(
  state: Pick<GuildState, "day" | "storyStarted">,
  id: string,
) {
  const started = state.storyStarted[id];
  return started !== undefined && state.day > started;
}
