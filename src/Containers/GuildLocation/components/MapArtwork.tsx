import { useId } from "react";
import type { WorldLocation } from "@/Data/world";

const trees = [
  [55, 55],
  [78, 75],
  [53, 104],
  [95, 47],
  [747, 65],
  [779, 90],
  [761, 125],
  [792, 153],
  [60, 305],
  [84, 325],
  [113, 340],
  [740, 327],
  [769, 306],
  [792, 336],
];
const houses = [
  [290, 130],
  [330, 215],
  [450, 132],
  [487, 225],
  [370, 275],
  [565, 245],
  [590, 130],
  [227, 245],
  [655, 250],
];

export default function MapArtwork({ place }: { place: WorldLocation }) {
  const uid = useId().replace(/:/g, "");
  const city = place.kind === "capital";
  const riverside =
    place.id === "willowmere" ||
    place.kind === "river" ||
    place.kind === "bridge";
  const rural = place.kind === "village" && !riverside;
  const roadPath = city
    ? "M62 228H776M420 62v300M185 115l230 113 169-145M420 228l197 102"
    : place.id === "willowmere"
      ? "M82 302 230 220 378 192 500 105 558 82 738 25M378 192l-22-113M500 105l-38 195"
      : riverside
        ? "M82 302 230 220 378 192 558 182 738 102M378 192l-22-113M558 182l110 110"
        : "M66 174 275 194 423 193 637 307 812 337M423 193l-85-96M423 193l148-71";
  const localTrees =
    place.kind === "forest"
      ? [
          ...trees,
          [160, 120],
          [200, 95],
          [240, 145],
          [285, 70],
          [315, 105],
          [490, 110],
          [560, 80],
          [625, 135],
          [675, 100],
          [140, 265],
          [195, 305],
          [270, 275],
          [520, 305],
          [590, 275],
          [660, 310],
        ]
      : trees;
  return (
    <svg
      viewBox="0 0 840 400"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="region-map-art"
    >
      <defs>
        <radialGradient id={`${uid}-paper`}>
          <stop stopColor="#e3d6a9" />
          <stop offset="1" stopColor="#b6a071" />
        </radialGradient>
        <pattern
          id={`${uid}-grid`}
          width="28"
          height="28"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M28 0H0v28"
            fill="none"
            stroke="#715a3c"
            strokeOpacity=".11"
          />
        </pattern>
        <pattern
          id={`${uid}-crops`}
          width="13"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M6 11V2m0 5L2 3m4 2 4-4"
            fill="none"
            stroke="#826b3e"
            strokeOpacity=".65"
          />
        </pattern>
        <g id={`${uid}-tree`}>
          <path
            d="m0-19-12 21h7l-10 13h30L5 2h7Z"
            fill="#76835a"
            stroke="#506044"
            strokeWidth="1"
          />
          <path d="M0 5v15" stroke="#66543a" />
        </g>
        <g id={`${uid}-house`}>
          <path d="M-14-4h28v21h-28Z" fill="#cab382" stroke="#7a5d40" />
          <path d="m-19-3 19-16L19-3Z" fill="#997956" stroke="#6d5239" />
          <path d="M-3 17V5h7v12M-10 2h4v5h-4m13-5h4v5H3" fill="#705c43" />
        </g>
      </defs>
      <path fill={`url(#${uid}-paper)`} d="M0 0h840v400H0z" />
      <path fill={`url(#${uid}-grid)`} d="M0 0h840v400H0z" />
      <path
        d="M35 113Q155 62 310 91T610 105T814 80M28 300q200-55 360-18t424-21M100 350q250-70 435-21t267-32"
        fill="none"
        stroke="#927d51"
        strokeOpacity=".25"
      />
      {riverside ? (
        <>
          <path
            d="M588-20q-80 100-35 180t-18 140-38 120"
            stroke="#7b866b"
            strokeWidth="65"
            fill="none"
          />
          <path
            d="M588-20q-80 100-35 180t-18 140-38 120"
            stroke="#a1ad8d"
            strokeWidth="52"
            fill="none"
          />
        </>
      ) : null}
      {rural ? (
        <>
          <path
            d="M100 117 252 96l28 101-168 22Z"
            fill={`url(#${uid}-crops)`}
            stroke="#9a8251"
          />
          <path
            d="m97 239 152-12 17 89-165 12Z"
            fill={`url(#${uid}-crops)`}
            stroke="#9a8251"
          />
          <path
            d="m600 273 146 13-9 51-147-7Z"
            fill={`url(#${uid}-crops)`}
            stroke="#9a8251"
          />
        </>
      ) : null}
      <path
        d={roadPath}
        stroke="#8e7751"
        strokeWidth="16"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={roadPath}
        stroke="#cfbb87"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {city ? (
        <>
          <path
            d="M126 228V75l125-35h352l118 40v148m0 29v88H126v-88"
            fill="none"
            stroke="#80684a"
            strokeWidth="13"
          />
          <path
            d="M126 228V75l125-35h352l118 40v148m0 29v88H126v-88"
            fill="none"
            stroke="#b8a079"
            strokeWidth="7"
          />
          {[
            [126, 80],
            [250, 40],
            [603, 40],
            [721, 80],
            [126, 345],
            [721, 345],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <rect
                x={x - 12}
                y={y - 12}
                width="24"
                height="24"
                fill="#a58e68"
                stroke="#735c41"
              />
              <path
                d={`M${x - 12} ${y - 14}h24`}
                stroke="#735c41"
                strokeWidth="4"
                strokeDasharray="4 3"
              />
            </g>
          ))}
        </>
      ) : null}
      {riverside ? (
        <g
          stroke="#705b3d"
          fill="#c5ab79"
          transform={
            place.id === "willowmere" ? "translate(0 -100)" : undefined
          }
        >
          <path d="m514 174 65-15 4 24-65 15Z" strokeWidth="2" />
          <path
            d="m520 173 5 23m5-25 5 23m5-25 5 23m5-25 5 23m5-25 5 23m5-25 5 23"
            strokeWidth="1.5"
          />
        </g>
      ) : null}
      {(place.population
        ? place.id === "willowmere"
          ? houses.filter(([x]) => x < 500)
          : houses
        : []
      ).map(([x, y], i) => (
        <use
          key={i}
          href={`#${uid}-house`}
          transform={`translate(${x} ${y}) scale(${city ? 1 : 0.85})`}
          opacity=".82"
        />
      ))}
      {localTrees.map(([x, y], i) => (
        <use
          key={i}
          href={`#${uid}-tree`}
          transform={`translate(${x} ${y})`}
          opacity=".8"
        />
      ))}
      <g stroke="#775f40" fill="none" opacity=".72">
        <path d="M10 10h820v380H10zM16 16h808v368H16z" />
        <path
          d="M20 39V20h19m762 0h19v19m0 322v19h-19M39 380H20v-19"
          strokeWidth="2"
        />
      </g>
      <g transform="translate(78 58)" stroke="#6e5438" fill="#e0cea1">
        <path d="m0-22 5 17 17 5-17 5-5 17-5-17-17-5 17-5Z" />
        <path d="M0-22v22h-22L-5-5ZM22 0H0v22l5-17Z" fill="#6e5438" />
        <text
          y="-27"
          textAnchor="middle"
          fontSize="10"
          fill="#59412d"
          stroke="none"
        >
          N
        </text>
      </g>
    </svg>
  );
}
