import {
  Castle,
  Trees,
  Route,
  Waves,
  Hammer,
  MapPin,
  Landmark,
  LockKeyhole,
} from "lucide-react";
import { worldLocations } from "@/Data/world";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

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

export default function GuildWorldMap({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const discovered = useGuildPrototypeStore((state) => state.world.discovered);
  const icons = {
    capital: Castle,
    village: Landmark,
    forest: Trees,
    road: Route,
    river: Waves,
    bridge: Hammer,
    site: MapPin,
  };
  return (
    <div className="c-map">
      <svg viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <radialGradient id="c-map-wash">
            <stop stopColor="#ded2a6" />
            <stop offset=".72" stopColor="#c5b685" />
            <stop offset="1" stopColor="#a48b5d" />
          </radialGradient>
          <pattern
            id="c-map-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path d="M32 0H0v32" fill="none" stroke="#644d34" opacity=".18" />
          </pattern>
          <pattern
            id="c-map-hatch"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(27)"
          >
            <path d="M1 0v5" stroke="#6a4934" strokeOpacity=".24" />
          </pattern>
          <g id="c-ridge">
            <path
              d="m-31 17 15-18 6 2L1-20l11 11 9 6 13 20Z"
              fill="#b29a6d"
              stroke="#604b36"
              strokeWidth="1.2"
            />
            <path
              d="m1-20 5 18-5 6 12 3 9 10H-7l-1-8 6-10Z"
              fill="url(#c-map-hatch)"
            />
            <path
              d="m-14-3 4 4 5-5 5 5 4-6 9 2M-31 20h23m23 1h20"
              fill="none"
              stroke="#73573d"
            />
          </g>
          <g id="c-wood">
            <path
              d="m-13 6 8-13 7 13Zm9 2L5-12l9 20Zm11 2 8-13 7 13Z"
              fill="#687452"
              stroke="#48563c"
              strokeWidth=".8"
            />
            <path d="M-5 5v5M5 7v6m10-4v5" stroke="#48563c" />
          </g>
        </defs>
        <rect width="640" height="360" fill="url(#c-map-wash)" />
        <rect width="640" height="360" fill="url(#c-map-grid)" />
        <path
          d="M0 116C93 83 143 103 203 67s125 26 175 13S541 73 640 149v-149H0Zm0 138c71-8 118 56 213 51s107 35 175 22 160 17 252-78v111H0Z"
          fill="#8a805c"
          opacity=".2"
        />
        <path
          d="M0 248c103-43 115-30 177-49s69-13 118 12 90 11 144-17 155-34 201 9M0 272c106-45 123-36 177-54s66-9 118 16 94 10 153-16 149-21 192 7M0 285c112-43 128-44 182-55s71-1 114 19 107 10 159-14 140-16 185 3"
          fill="none"
          stroke="#92764f"
          opacity=".4"
        />
        {hills.map(([x, y, scale]) => (
          <use
            key={x}
            href="#c-ridge"
            transform={`translate(${x} ${y}) scale(${scale})`}
          />
        ))}
        <path
          d="M350-12c-12 43-52 62-37 105s36 64 5 101-7 56-40 86-18 48-23 85"
          fill="none"
          stroke="#616f67"
          strokeWidth="12"
          opacity=".7"
        />
        <path
          d="M350-12c-12 43-52 62-37 105s36 64 5 101-7 56-40 86-18 48-23 85"
          fill="none"
          stroke="#9ba28b"
          strokeWidth="7"
        />
        <path
          d="M149 112c56 24 84 54 125 63s60 16 75 28 56 32 129 51M224 220c38 0 64-41 102-41s84-13 135-62"
          fill="none"
          stroke="#82543b"
          strokeWidth="2.2"
          strokeDasharray="5 5"
        />
        {worldLocations
          .filter((place) => discovered[place.id] !== undefined)
          .flatMap((place) =>
            (place.connects ?? []).flatMap((id) => {
              const target = worldLocations.find(
                (candidate) => candidate.id === id,
              );
              return target && discovered[id] !== undefined ? (
                <path
                  key={place.id + id}
                  d={
                    "M" +
                    place.position[0] * 6.4 +
                    " " +
                    place.position[1] * 3.6 +
                    " L" +
                    target.position[0] * 6.4 +
                    " " +
                    target.position[1] * 3.6
                  }
                  fill="none"
                  stroke="#6d4f31"
                  strokeWidth="1.4"
                  strokeDasharray="3 4"
                />
              ) : (
                []
              );
            }),
          )}
        {woods.map(([x, y]) => (
          <use key={x} href="#c-wood" transform={`translate(${x} ${y})`} />
        ))}
        <g fill="none" stroke="#786047" opacity=".66">
          <path d="M10 10h620v340H10zM15 15h610v330H15z" />
          <path
            d="M17 38V17h21m564 0h21v21m0 284v21h-21m-564 0H17v-21"
            strokeWidth="2"
          />
        </g>
        <g transform="translate(60 69)" stroke="#6f5237" fill="none">
          <circle r="24" opacity=".65" />
          <circle r="18" opacity=".4" />
          <path d="M0-27 5-5 27 0 5 5 0 27-5 5-27 0-5-5Z" fill="#e3ce9b" />
          <path d="M0-27 0 0-27 0-5-5ZM27 0 0 0v27L5 5Z" fill="#6f5237" />
          <text
            y="-31"
            textAnchor="middle"
            fontFamily="Georgia"
            fontSize="10"
            fill="#5d412b"
            stroke="none"
          >
            N
          </text>
        </g>
        <g
          fill="#64533a"
          fontFamily="Georgia"
          fontStyle="italic"
          fontSize="11"
          letterSpacing="2"
          opacity=".8"
        >
          <text x="333" y="88" transform="rotate(-5 333 88)">
            Punggung Aurel
          </text>
          <text x="58" y="245" transform="rotate(-11 58 245)">
            Hutan Mistwood
          </text>
          <text x="294" y="278" transform="rotate(-15 294 278)">
            Sungai Barat
          </text>
        </g>
      </svg>
      {worldLocations.map((place) => {
        const known = discovered[place.id] !== undefined;
        const Icon = known ? icons[place.kind] : LockKeyhole;
        return (
          <button
            type="button"
            className={known ? "c-map-pin" : "c-map-pin w-map-locked"}
            key={place.id}
            style={{
              left: place.position[0] + "%",
              top: place.position[1] + "%",
            }}
            aria-label={
              known ? "Buka profil " + place.name : "Wilayah belum dikenal"
            }
            disabled={!known}
            aria-pressed={selected === place.id}
            onClick={() => onSelect(place.id)}
          >
            <span>
              <Icon size={16} aria-hidden="true" />
            </span>
            <strong>{known ? place.name : "Belum dikenal"}</strong>
          </button>
        );
      })}
      <span className="c-map-caption">PETA GUILD · LEMBAH VALENWOOD</span>
    </div>
  );
}
