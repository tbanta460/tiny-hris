import type { GuildRequest, Institution } from "@/Types/guild";
import { GUILD_ORIGIN } from "./travel";
import { institutionJob } from "./institutions";
import { isEventWork } from "./memberProgression";

export const localRequestTemplates = [
  {
    key: "herbs",
    title: "Gather herbs near the West Gate",
    kind: "gathering",
    issuer: "Aurelia Herbalist",
    siteId: "west-gate",
    description:
      "Gather common medicinal herbs from the safe meadows outside Aurelia.",
    briefing:
      "Pick the marked herbs near the West Gate and deliver them to the herbalist before evening.",
    reward: 90,
    cost: 4,
    traits: ["Observation"],
  },
  {
    key: "mushrooms",
    title: "Collect edible mushrooms",
    kind: "gathering",
    issuer: "Aurelia Market Cook",
    siteId: "west-gate",
    description:
      "Collect edible mushrooms along Aurelia's nearby gathering paths.",
    briefing:
      "Stay on the marked paths, collect familiar edible varieties, and return the basket to the market before evening.",
    reward: 75,
    cost: 2,
    traits: ["Observation"],
  },
  {
    key: "lost-cat",
    title: "Find a missing cat",
    kind: "support",
    issuer: "Aurelia Resident",
    siteId: "square",
    description: "A resident's cat has gone missing around the town square.",
    briefing:
      "Search the nearby alleys and bring the cat safely back to its owner before evening.",
    reward: 65,
    cost: 0,
    traits: ["Support"],
  },
  {
    key: "market-help",
    title: "Help residents at the market",
    kind: "support",
    issuer: "Aurelia Market Vendors",
    siteId: "market",
    description:
      "Help residents carry supplies and arrange their market stalls.",
    briefing:
      "Assist the vendors through the market day, then return to the guild in the evening.",
    reward: 80,
    cost: 0,
    traits: ["Support"],
  },
  {
    key: "materials",
    title: "Collect materials for small repairs",
    kind: "gathering",
    issuer: "Aurelia Carpenter",
    siteId: "square",
    description:
      "Collect nearby timber offcuts and usable materials for household repairs.",
    briefing:
      "Gather the requested materials from local yards and deliver them to the carpenter. The work finishes before evening.",
    reward: 90,
    cost: 4,
    traits: ["Endurance"],
  },
] satisfies {
  key: string;
  title: string;
  kind: GuildRequest["kind"];
  issuer: string;
  siteId: string;
  description: string;
  briefing: string;
  reward: number;
  cost: number;
  traits: string[];
}[];

export function refreshLocalRequests(requests: GuildRequest[], day: number) {
  const next = [...requests];
  for (const template of localRequestTemplates) {
    const prefix = `local-${template.key}-`;
    const id = `${prefix}${day}`;
    if (
      next.some(
        (request) =>
          request.id === id ||
          (request.id.startsWith(prefix) &&
            ["open", "active"].includes(request.status)),
      )
    )
      continue;
    const { key: _key, ...definition } = template;
    next.push({
      ...definition,
      traits: [...definition.traits],
      id,
      rank: "I",
      location: "Aurelia",
      locationId: GUILD_ORIGIN,
      duration: 1,
      workDays: 1,
      partySize: 1,
      recommended: 0,
      postedDay: day,
      status: "open",
      threatReduction: 0,
    });
  }
  return next;
}

export const isLocalRequest = (request: Pick<GuildRequest, "id">) =>
  localRequestTemplates.some((template) =>
    request.id.startsWith(`local-${template.key}-`),
  );

/** Replace only unaccepted introductory trips; preserve journeys already in progress. */
export function upgradeLocalRequests(
  requests: GuildRequest[],
  day: number,
  institutions: Institution[] = [],
) {
  return refreshLocalRequests(
    requests.map((request) => {
      if (request.status !== "open") return request;
      if (["visit-alderfall", "visit-willowmere"].includes(request.id))
        return { ...request, status: "expired" as const };
      const institution = institutions.find(
        (i) =>
          request.institutionId === i.id &&
          request.id.startsWith(`institution-${i.id}-`),
      );
      return institution && !isEventWork(request) && request.rank === "I"
        ? { ...institutionJob(institution, request.postedDay), id: request.id }
        : request;
    }),
    day,
  );
}
