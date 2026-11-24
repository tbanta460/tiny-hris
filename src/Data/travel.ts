import { locationById } from "./world";
import type { GuildRequest } from "@/Types/guild";

export const GUILD_ORIGIN = "aurelia";
export const TRAVEL_KM_PER_DAY = 20;
export interface WorldRoute {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  /** Cartographic bends only; distances and pathfinding use the route above. */
  mapVia?: (string | [number, number])[];
}
// Distances are game design values, independent of map pixel coordinates.
export const worldRoutes: WorldRoute[] = [
  {
    id: "west-road-bridge",
    from: "west-road",
    to: "bridge",
    distanceKm: 2,
    mapVia: [
      [45, 57],
      [44, 64],
    ],
  },
  {
    id: "west-road-alderfall",
    from: "west-road",
    to: "alderfall",
    distanceKm: 12,
    mapVia: [
      [38, 54],
      [34, 55],
    ],
  },
  {
    id: "alderfall-willowmere",
    from: "alderfall",
    to: "willowmere",
    distanceKm: 12,
    // Both villages are west of the river; this farm road needs no bridge crossing.
    mapVia: [
      [31, 65],
      [35, 76],
    ],
  },
  {
    id: "alderfall-mistwood",
    from: "alderfall",
    to: "mistwood",
    distanceKm: 8,
    mapVia: [[23, 49]],
  },
  {
    id: "aurelia-bridge",
    from: "aurelia",
    to: "bridge",
    distanceKm: 6,
    mapVia: [
      [55, 52],
      [52, 64],
    ],
  },
  {
    id: "bridge-willowmere",
    from: "bridge",
    to: "willowmere",
    distanceKm: 14,
    mapVia: [
      [44, 64],
      [44, 66],
      [42, 74],
    ],
  },
  {
    id: "bridge-river",
    from: "bridge",
    to: "river",
    distanceKm: 10,
    mapVia: [
      [52, 64],
      [52, 70],
    ],
  },
  {
    id: "aurelia-emberfall",
    from: "aurelia",
    to: "emberfall",
    distanceKm: 20,
    mapVia: [[66, 43]],
  },
  {
    id: "aurelia-silverdeep",
    from: "aurelia",
    to: "silverdeep",
    distanceKm: 28,
    mapVia: [
      [66, 56],
      [75, 63],
    ],
  },
  {
    id: "aurelia-northwatch",
    from: "aurelia",
    to: "northwatch",
    distanceKm: 32,
    mapVia: [[57, 27]],
  },
  {
    id: "northwatch-eldergrove",
    from: "northwatch",
    to: "eldergrove",
    distanceKm: 16,
    mapVia: [
      [69, 13],
      [78, 16],
    ],
  },
  {
    id: "mistwood-willowmere",
    from: "mistwood",
    to: "willowmere",
    distanceKm: 24,
    mapVia: [
      [19, 62],
      [31, 74],
    ],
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
export const formatTravelDays = (days: number) => `${days} days`;
