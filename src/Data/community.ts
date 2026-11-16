import type { GuildRequest, GuildState } from "@/Types/guild";

export type CommunityPriority = 1 | 2 | 3;

export const priorityLabel = {
  1: "Tingkat 1 · Biasa",
  2: "Tingkat 2 · Mendesak",
  3: "Tingkat 3 · Darurat",
} satisfies Record<CommunityPriority, string>;

type CommunityView = Pick<GuildState, "community" | "westernArc">;

export function requestPriority(
  request: GuildRequest,
  state: CommunityView,
): CommunityPriority | null {
  if (request.kind === "story") return null;
  if (request.eventPriority)
    return { low: 1, medium: 2, high: 3 }[
      request.eventPriority
    ] as CommunityPriority;
  if (
    [
      "alderfall-fields",
      "alderfall-relief",
      "alderfall-replant",
      "caravan",
    ].includes(request.id)
  ) {
    const { grainDays } = state.community;
    if (grainDays <= 3) return 3;
    if (grainDays <= 6) return 2;
    return 1;
  }
  if (
    request.id === "west-gate" ||
    request.id === "west-river-outbreak" ||
    (request.id === "west-outbreak" && state.westernArc.outbreakLinked)
  )
    return 3;
  return ["mine", "willowmere-bridge", "west-river", "west-outbreak"].includes(
    request.id,
  )
    ? 2
    : 1;
}
