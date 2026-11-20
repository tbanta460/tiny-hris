import type { GuildReport, GuildState } from "@/Types/guild";

// Finish expeditions already started in older saves without replaying chapter effects.
export function advanceStory(
  state: GuildState,
  day: number,
  completed: ReadonlySet<string>,
) {
  const reports: GuildReport[] = state.requests
    .filter((request) => request.kind === "story" && completed.has(request.id))
    .map((request) => ({
      id: `${request.id}-ending`,
      day,
      title: `Report from ${request.location}`,
      body: "The team returned with royal investigation records. Its findings are preserved in the chronicle.",
      chapterId: request.id,
      type: "world",
      unread: true,
    }));
  return { reports, grainLoss: 0 };
}
