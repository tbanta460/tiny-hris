import type { GuildRequest, GuildState } from "@/Types/guild";
import { balanceOpenRequest } from "./questBalance";

export const boardTierTemplates = [
  {
    id: "wolf-pack",
    rank: "II",
    title: "Thin the Thorn Wolf pack",
    monsterId: "thorn-wolf",
    count: 2,
    locationId: "aurelia",
    location: "Aurelia",
    team: 2,
    workDays: 1,
    cost: 12,
    description:
      "Thorn Wolves are stalking the outer fields. Drive the pack away before workers return.",
  },
  {
    id: "ruin-golem",
    rank: "III",
    title: "Clear the golem at Emberfall",
    monsterId: "ruin-golem",
    count: 1,
    locationId: "emberfall",
    location: "Emberfall Mine",
    team: 3,
    workDays: 1,
    cost: 30,
    description:
      "A Ruin Golem blocks an old worksite. Prepare attacks that can overcome its armor.",
  },
  {
    id: "ridge-wyvern",
    rank: "IV",
    title: "Hunt the ridge Wyvern",
    monsterId: "wyvern",
    count: 1,
    locationId: "silverdeep",
    location: "Silverdeep Ridge",
    team: 3,
    workDays: 1,
    cost: 60,
    description:
      "A Wyvern hunts above the ridge. The team needs sufficient range and protection.",
  },
  {
    id: "ember-dragon",
    rank: "V",
    title: "Slay the Ember Dragon",
    monsterId: "ember-dragon",
    count: 1,
    locationId: "silverdeep",
    location: "Silverdeep Ridge",
    team: 4,
    workDays: 2,
    cost: 100,
    description:
      "An Ember Dragon threatens the ridge. Prepare a mature team with suitable range, skills, and supplies.",
  },
] as const;

export function refreshTierRequests(
  state: Pick<GuildState, "members" | "requests" | "world" | "day">,
) {
  const next = [...state.requests];
  const highest = Math.max(
    1,
    ...state.members.filter((m) => m.status !== "dead").map((m) => m.rank),
  );
  for (const [index, t] of boardTierTemplates.entries()) {
    if (
      highest < index + 2 ||
      state.world.discovered[t.locationId] === undefined
    )
      continue;
    const previous = next.filter((r) => r.boardTemplateId === t.id);
    if (previous.some((r) => r.status === "open" || r.status === "active"))
      continue;
    if (previous.some((r) => state.day - r.postedDay < 7 + index * 3)) continue;
    const request: GuildRequest = {
      id: `board-${t.id}-${state.day}`,
      boardTemplateId: t.id,
      title: t.title,
      rank: t.rank,
      kind: "hunt",
      location: t.location,
      locationId: t.locationId,
      issuer: "Valenwood Residents",
      description: t.description,
      briefing: `${t.description} Suggested team size: ${t.team}. Choose members by their actual combat abilities.`,
      encounter: { monsterId: t.monsterId, count: t.count },
      suggestedTeamSize: t.team,
      workDays: t.workDays,
      duration: 1,
      reward: 0,
      cost: t.cost,
      recommended: 0,
      partySize: 1,
      traits: ["Combat"],
      postedDay: state.day,
      status: "open",
      threatReduction: 0,
    };
    next.push(balanceOpenRequest(request));
  }
  return next;
}
