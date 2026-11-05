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
      title: `Laporan dari ${request.location}`,
      body: "Tim kembali membawa catatan penyelidikan kerajaan. Temuan telah disimpan dalam kronik.",
      chapterId: request.id,
      type: "world",
      unread: true,
    }));
  return { reports, grainLoss: 0 };
}
