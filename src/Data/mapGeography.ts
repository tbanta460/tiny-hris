import { locationById } from "./world";
import type { WorldRoute } from "./travel";

/** Geography is authored in the map's 640 × 360 coordinate space. */
export const mapPoint = (point: [number, number]): [number, number] => [
  point[0] * 6.4,
  point[1] * 3.6,
];
export const bridgePoint = mapPoint(locationById("bridge")!.position);

// The channel and bridge share one anchor, so a moved bridge stays on the water.
export const riverPath = `M350 -12 C338 18 305 43 312 72 S338 123 322 154 S${bridgePoint[0]} 198 ${bridgePoint[0]} ${bridgePoint[1]} C${bridgePoint[0]} 252 289 268 285 288 S275 336 277 372`;
export const irrigationPath = "M322 154 Q313 177 278 185 T207 201";

export function routeMapPath(route: WorldRoute) {
  const points = [route.from, ...(route.mapVia ?? []), route.to].map((point) =>
    mapPoint(typeof point === "string" ? locationById(point)!.position : point),
  );
  return points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`)
    .join(" ");
}
