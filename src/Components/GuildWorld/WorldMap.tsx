import {
  Castle,
  Flame,
  Trees,
  Route,
  Waves,
  MapPin,
  Landmark,
  LockKeyhole,
} from "lucide-react";
import { worldRoutes } from "@/Data/travel";
import { worldLocations } from "@/Data/world";
import { forestZones } from "@/Data/forests";
import {
  bridgePoint,
  irrigationPath,
  riverPath,
  routeMapPath,
} from "@/Data/mapGeography";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";

const hills = [
  [51, 61, 0.9],
  [94, 49, 1.4],
  [142, 66, 1],
  [181, 39, 1.3],
  [218, 57, 1],
  [264, 31, 1.6],
  [302, 58, 1.3],
  [348, 43, 1.6],
  [386, 62, 1.1],
  [422, 29, 1.35],
  [472, 52, 1.6],
  [515, 75, 1],
  [556, 69, 1.15],
  [590, 109, 0.75],
  [581, 166, 1],
  [609, 195, 0.65],
  [47, 267, 1.1],
  [90, 288, 1.2],
  [124, 305, 0.8],
  [552, 320, 0.9],
  [597, 303, 1],
  [575, 285, 0.65],
];

const woods = [
  [97, 140],
  [123, 154],
  [110, 179],
  [143, 195],
  [126, 211],
  [75, 187],
  [81, 224],
  [59, 157],
  [208, 95],
  [233, 119],
  [218, 145],
  [244, 164],
  [266, 112],
  [292, 133],
  [401, 121],
  [424, 145],
  [456, 159],
  [475, 187],
  [507, 153],
  [512, 202],
  [531, 223],
  [544, 195],
  [569, 222],
  [414, 267],
  [380, 294],
  [408, 311],
  [442, 321],
  [336, 306],
];

function BridgeMarker({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M2 10h20M3 7v13m18-13v13M6 10v10m12-10v10M6 18a6 6 0 0 1 12 0M3 7h3m12 0h3" />
    </svg>
  );
}

export default function GuildWorldMap({
  selected,
  onSelect,
  appearance = "parchment",
}: {
  selected: string | null;
  onSelect: (id: string) => void;
  appearance?: "parchment" | "slate";
}) {
  const discovered = useGuildData((state) => state.world.discovered);
  const forests = useGuildData((state) => state.forests);
  const icons = {
    capital: Castle,
    village: Landmark,
    forest: Trees,
    road: Route,
    river: Waves,
    bridge: BridgeMarker,
    site: MapPin,
  };
  return (
    <div className={`c-map${appearance === "slate" ? " c-map-slate" : ""}`}>
      <svg viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <radialGradient id="c-map-wash">
            <stop stopColor="var(--map-wash-center, #ded2a6)" />
            <stop offset=".72" stopColor="var(--map-wash-mid, #c5b685)" />
            <stop offset="1" stopColor="var(--map-wash-edge, #a48b5d)" />
          </radialGradient>
          <pattern
            id="c-map-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M32 0H0v32"
              fill="none"
              stroke="var(--map-grid, #644d34)"
              opacity=".18"
            />
          </pattern>
          <pattern
            id="c-map-hatch"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(27)"
          >
            <path
              d="M1 0v5"
              stroke="var(--map-hatch, #6a4934)"
              strokeOpacity=".24"
            />
          </pattern>
          <g id="c-ridge">
            <path
              d="m-31 17 15-18 6 2L1-20l11 11 9 6 13 20Z"
              fill="var(--map-ridge, #b29a6d)"
              stroke="var(--map-ridge-line, #604b36)"
              strokeWidth="1.2"
            />
            <path
              d="m1-20 5 18-5 6 12 3 9 10H-7l-1-8 6-10Z"
              fill="url(#c-map-hatch)"
            />
            <path
              d="m-14-3 4 4 5-5 5 5 4-6 9 2M-31 20h23m23 1h20"
              fill="none"
              stroke="var(--map-ridge-line, #73573d)"
            />
          </g>
          <g id="c-wood">
            <path
              d="m-13 6 8-13 7 13Zm9 2L5-12l9 20Zm11 2 8-13 7 13Z"
              fill="var(--map-wood, #687452)"
              stroke="var(--map-wood-line, #48563c)"
              strokeWidth=".8"
            />
            <path
              d="M-5 5v5M5 7v6m10-4v5"
              stroke="var(--map-wood-line, #48563c)"
            />
          </g>
          <path id="c-river-channel" d={riverPath} />
        </defs>
        <rect width="640" height="360" fill="url(#c-map-wash)" />
        <rect width="640" height="360" fill="url(#c-map-grid)" />
        <path
          d="M0 116C93 83 143 103 203 67s125 26 175 13S541 73 640 149v-149H0Zm0 138c71-8 118 56 213 51s107 35 175 22 160 17 252-78v111H0Z"
          fill="var(--map-terrain, #8a805c)"
          opacity=".2"
        />
        <path
          d="M0 248c103-43 115-30 177-49s69-13 118 12 90 11 144-17 155-34 201 9M0 272c106-45 123-36 177-54s66-9 118 16 94 10 153-16 149-21 192 7M0 285c112-43 128-44 182-55s71-1 114 19 107 10 159-14 140-16 185 3"
          fill="none"
          stroke="var(--map-contour, #92764f)"
          opacity=".4"
        />
        {appearance === "slate" ? (
          <g
            className="c-map-forest-cover"
            fill="var(--map-wood-line)"
            opacity=".075"
          >
            <path d="M43 136c18-28 44-19 64-7s39 20 51 48 5 55-23 61-38-16-67-12-37-26-25-49-9-22 0-41Z" />
            <path d="M189 93c27-19 47 5 66 1s42 9 48 34-22 43-46 38-26-22-45-17-44-24-23-56Z" />
            <path d="M392 116c25-13 52 18 77 17s55-10 72 12 38 41 42 65-30 33-56 21-40-2-63-20-52-33-70-48-19-36-2-47Z" />
            <path d="M333 293c20-18 45-26 66-17s31 17 49 20 32 26 10 36-40-5-58-6-44 6-60-5-20-16-7-28Z" />
          </g>
        ) : null}
        {hills.map(([x, y, scale]) => (
          <use
            key={x}
            href="#c-ridge"
            transform={`translate(${x} ${y}) scale(${scale})`}
          />
        ))}
        <path
          d={riverPath}
          fill="none"
          stroke="var(--map-river-edge, #617268)"
          strokeWidth="14"
          opacity=".7"
        />
        <path
          d={riverPath}
          fill="none"
          stroke="var(--map-river, #a1b2a0)"
          strokeWidth="9"
        />
        <path
          d={irrigationPath}
          fill="none"
          stroke="var(--map-irrigation, #819c86)"
          strokeWidth="3"
        />
        {worldRoutes
          .filter(
            (route) =>
              discovered[route.from] !== undefined &&
              discovered[route.to] !== undefined,
          )
          .map((route) => {
            const from = worldLocations.find(
              (place) => place.id === route.from,
            )!;
            const to = worldLocations.find((place) => place.id === route.to)!;
            return (
              <path
                key={route.id}
                d={routeMapPath(route)}
                fill="none"
                stroke="var(--map-road, #6d4f31)"
                strokeWidth="1.4"
                strokeDasharray="3 4"
              >
                <title>
                  {from.name}–{to.name}: {route.distanceKm} km
                </title>
              </path>
            );
          })}
        <g transform={`translate(${bridgePoint.join(" ")})`} aria-hidden="true">
          <path
            d="M-19-6H19V6H-19Z"
            fill="var(--map-bridge, #c7aa77)"
            stroke="var(--map-bridge-line, #6b5034)"
            strokeWidth="1.5"
          />
          <path
            d="M-15-6V6M-9-6V6M-3-6V6M3-6V6M9-6V6M15-6V6M-21-8H21M-21 8H21"
            fill="none"
            stroke="var(--map-bridge-line, #765838)"
            strokeWidth="1.3"
          />
        </g>
        <g
          fill="none"
          stroke="var(--map-river-ink, #587263)"
          strokeWidth="1.4"
          opacity=".85"
        >
          <path d="m323 114 4 5 5-4m-52 194 4 5 5-4" />
        </g>
        {woods.map(([x, y]) => (
          <use key={x} href="#c-wood" transform={`translate(${x} ${y})`} />
        ))}
        <g fill="none" stroke="var(--map-grid, #786047)" opacity=".66">
          <path d="M10 10h620v340H10zM15 15h610v330H15z" />
          <path
            d="M17 38V17h21m564 0h21v21m0 284v21h-21m-564 0H17v-21"
            strokeWidth="2"
          />
        </g>
        <g
          transform="translate(60 69)"
          stroke="var(--map-compass, #6f5237)"
          fill="none"
        >
          <circle r="24" opacity=".65" />
          <circle r="18" opacity=".4" />
          <path
            d="M0-27 5-5 27 0 5 5 0 27-5 5-27 0-5-5Z"
            fill="var(--map-compass-light, #e3ce9b)"
          />
          <path
            d="M0-27 0 0-27 0-5-5ZM27 0 0 0v27L5 5Z"
            fill="var(--map-compass, #6f5237)"
          />
          <text
            y="-31"
            textAnchor="middle"
            fontFamily="Georgia"
            fontSize="10"
            fill="var(--map-ink, #5d412b)"
            stroke="none"
          >
            N
          </text>
        </g>
        <g
          fill="var(--map-ink, #64533a)"
          fontFamily="Georgia"
          fontStyle="italic"
          fontSize="11"
          letterSpacing="2"
          opacity=".8"
        >
          <text x="333" y="88" transform="rotate(-5 333 88)">
            {" "}
            Aurel Ridge{" "}
          </text>
          <text x="58" y="245" transform="rotate(-11 58 245)">
            {" "}
            Mistwood Forest{" "}
          </text>
          <text fill="var(--map-river-ink, #425b4b)" letterSpacing="1" dy="-10">
            <textPath href="#c-river-channel" startOffset="27%">
              {" "}
              West River{" "}
            </textPath>
          </text>
          <text x="212" y="216" fontSize="8" letterSpacing=".5">
            {" "}
            Irrigation channel{" "}
          </text>
        </g>
      </svg>
      {worldLocations.map((place) => {
        const known = discovered[place.id] !== undefined;
        const burning =
          place.id === "mistwood" &&
          forests?.fires.some(
            (fire) => fire.zoneId === "mistwood" && fire.status === "burning",
          );
        const Icon = known
          ? burning
            ? Flame
            : icons[place.kind]
          : LockKeyhole;
        return (
          <button
            type="button"
            className={`${known ? "c-map-pin" : "c-map-pin w-map-locked"}${burning ? " is-forest-burning" : ""}`}
            key={place.id}
            data-location={place.id}
            style={{
              left: place.position[0] + "%",
              top: place.position[1] + "%",
            }}
            aria-label={
              known
                ? "Open profile " + place.name + (burning ? " · Fire" : "")
                : "Undiscovered region"
            }
            disabled={!known}
            aria-pressed={selected === null ? undefined : selected === place.id}
            onClick={() => onSelect(place.id)}
          >
            <span>
              <Icon size={16} aria-hidden="true" />
            </span>
            <strong>{known ? place.name : "Undiscovered"}</strong>
          </button>
        );
      })}
      {forestZones
        .filter(
          (zone) =>
            zone.id !== "mistwood" && discovered[zone.locationId] !== undefined,
        )
        .map((zone) => {
          const burning = forests?.fires.some(
            (fire) => fire.zoneId === zone.id && fire.status === "burning",
          );
          const Icon = burning ? Flame : Trees;
          return (
            <button
              type="button"
              className={`c-map-pin${burning ? " is-forest-burning" : ""}`}
              key={zone.id}
              data-location={zone.id}
              style={{
                left: `${zone.position[0]}%`,
                top: `${zone.position[1]}%`,
              }}
              aria-label={`Open habitat ${zone.name}${burning ? " · Fire" : ""}`}
              onClick={() => onSelect(zone.locationId)}
            >
              <span>
                <Icon size={16} aria-hidden="true" />
              </span>
              <strong>{zone.name}</strong>
            </button>
          );
        })}
      <span className="c-map-caption">GUILD MAP · VALENWOOD VALLEY</span>
      <span className="c-map-legend" aria-label="Map legend">
        <span>
          <i className="c-legend-river" /> River{" "}
        </span>
        <span>
          <i className="c-legend-road" /> Road{" "}
        </span>
      </span>
    </div>
  );
}
