import type { GuildRequest, GuildState, Institution } from "@/Types/guild";
import { isEventWork } from "./memberProgression";

export const relationTiers = [
  { min: 0, max: 24, label: "Distant", pricePercent: 130, extraDays: 2 },
  { min: 25, max: 49, label: "Strained", pricePercent: 115, extraDays: 1 },
  { min: 50, max: 74, label: "Neutral", pricePercent: 100, extraDays: 0 },
  { min: 75, max: 100, label: "Good", pricePercent: 85, extraDays: -1 },
] as const;
export const relationTier = (value: number) =>
  relationTiers.find((tier) => Math.max(0, Math.min(100, value)) <= tier.max)!;
export function institutionQuote(
  institution: Institution,
  baseCost = institution.price,
  baseDays = institution.duration,
) {
  const tier = relationTier(institution.relationship);
  return {
    baseCost,
    baseDays,
    cost: Math.ceil((baseCost * tier.pricePercent) / 100),
    days: Math.max(1, baseDays + tier.extraDays),
    tier,
  };
}
export function requestInstitution(
  state: Pick<GuildState, "institutions">,
  request: GuildRequest,
) {
  if (isEventWork(request)) return undefined;
  return state.institutions.find(
    (institution) => institution.id === request.institutionId,
  );
}
export const RELATION_SUCCESS = 8;
export const RELATION_FAILURE = -2;
export const INSTITUTION_OFFER_DELAY = 5;

export function institutionJob(
  institution: Institution,
  day: number,
): GuildRequest {
  const detail = {
    academy: {
      title: "Copy rune records at Aurelia Archives",
      location: "Aurelia",
      locationId: "aurelia",
      kind: "exploration" as const,
      description: "Solmere needs copies of rune records for its students.",
      reward: 220,
      cost: 15,
      duration: 1,
      traits: ["Observation", "Knowledge"],
    },
    healing: {
      title: "Prepare herb bundles for Whitehaven",
      location: "Aurelia",
      locationId: "aurelia",
      kind: "gathering" as const,
      description:
        "Prepare and sort common medicinal herbs at Aurelia's collection point for Whitehaven's healers.",
      reward: 110,
      cost: 5,
      duration: 1,
      traits: ["Observation", "Herbal knowledge"],
    },
    forge: {
      title: "Sort supplies for Ironroot",
      location: "Aurelia",
      locationId: "aurelia",
      kind: "support" as const,
      description:
        "Help Ironroot's local depot sort usable materials and prepare workshop supplies before evening.",
      reward: 100,
      cost: 5,
      duration: 1,
      traits: ["Support", "Endurance"],
    },
  }[institution.type];
  return {
    ...detail,
    id: `institution-${institution.id}-${day}`,
    institutionId: institution.id,
    rank: "I",
    issuer: institution.name,
    briefing: `${detail.description} Complete the work and submit your report to ${institution.name}. Relationship +${RELATION_SUCCESS} on success; failure on an accepted assignment reduces the relationship by ${-RELATION_FAILURE} points.`,
    workDays: 1,
    recommended: 45,
    partySize: 1,
    postedDay: day,
    status: "open",
    threatReduction: 0,
  };
}
