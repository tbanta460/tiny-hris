import { locationById } from "./world";
import type { GuildRequest } from "@/Types/guild";

export const GUILD_ORIGIN = "aurelia";
export const TRAVEL_KM_PER_DAY = 20;
export interface WorldRoute {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
}
// Distances are game design values, independent of map pixel coordinates.
export const worldRoutes: WorldRoute[] = [
  { id: "aurelia-west-road", from: "aurelia", to: "west-road", distanceKm: 8 },
  {
    id: "west-road-alderfall",
    from: "west-road",
    to: "alderfall",
    distanceKm: 12,
  },
  {
    id: "alderfall-mistwood",
    from: "alderfall",
    to: "mistwood",
    distanceKm: 8,
  },
  { id: "aurelia-bridge", from: "aurelia", to: "bridge", distanceKm: 12 },
  { id: "bridge-willowmere", from: "bridge", to: "willowmere", distanceKm: 8 },
  { id: "bridge-river", from: "bridge", to: "river", distanceKm: 4 },
  { id: "aurelia-emberfall", from: "aurelia", to: "emberfall", distanceKm: 20 },
  {
    id: "aurelia-silverdeep",
    from: "aurelia",
    to: "silverdeep",
    distanceKm: 28,
  },
  {
    id: "aurelia-northwatch",
    from: "aurelia",
    to: "northwatch",
    distanceKm: 32,
  },
  {
    id: "northwatch-eldergrove",
    from: "northwatch",
    to: "eldergrove",
    distanceKm: 16,
  },
  {
    id: "mistwood-willowmere",
    from: "mistwood",
    to: "willowmere",
    distanceKm: 24,
  },
];

export function planJourney(
  from: string,
  to: string,
  options: {
    knownLocationIds?: readonly string[];
    blockedRouteIds?: readonly string[];
  } = {},
) {
  if (!locationById(from) || !locationById(to)) return null;
  const known = options.knownLocationIds && new Set(options.knownLocationIds);
  if (known && (!known.has(from) || !known.has(to))) return null;
  const blocked = new Set(options.blockedRouteIds);
  const distances = new Map<string, number>([[from, 0]]);
  const previous = new Map<string, string>();
  const visited = new Set<string>();
  while (true) {
    const current = [...distances]
      .filter(([id]) => !visited.has(id))
      .sort((a, b) => a[1] - b[1])[0];
    if (!current) return null;
    const [id, distance] = current;
    if (id === to) break;
    visited.add(id);
    for (const route of worldRoutes) {
      if (blocked.has(route.id)) continue;
      const next =
        route.from === id ? route.to : route.to === id ? route.from : null;
      if (!next || (known && !known.has(next))) continue;
      const candidate = distance + route.distanceKm;
      if (candidate < (distances.get(next) ?? Infinity)) {
        distances.set(next, candidate);
        previous.set(next, id);
      }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(previous.get(path[0])!);
  const distanceKm = distances.get(to)!;
  const oneWayDays = Math.ceil(distanceKm / TRAVEL_KM_PER_DAY);
  return { path, distanceKm, oneWayDays, roundTripDays: oneWayDays * 2 };
}

export function requestTravel(
  request: Pick<GuildRequest, "locationId" | "workDays" | "workHours">,
  knownLocationIds?: readonly string[],
  origin = GUILD_ORIGIN,
) {
  if (!request.locationId) return null;
  const journey = planJourney(origin, request.locationId, {
    knownLocationIds,
  });
  if (!journey) return null;
  // Old saves may still store workHours. Convert once at the compatibility
  // boundary; new data, UI and scheduling all use whole in-world days.
  const workDays = Math.max(
    0,
    Math.ceil(request.workDays ?? (request.workHours ?? 8) / 8),
  );
  return {
    ...journey,
    workDays,
    durationDays: Math.max(1, journey.roundTripDays + workDays),
  };
}
export const formatTravelDays = (days: number) => `${days} hari`;
