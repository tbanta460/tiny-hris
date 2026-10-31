export default function RegionIllustration({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 520 230"
      fill="none"
      aria-label="Ilustrasi peta lembah Aurel, hutan Willowmere dan Tambang Emberfall"
      role="img"
    >
      <defs>
        <pattern
          id="map-grid"
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <path d="M22 0H0v22" stroke="currentColor" strokeOpacity=".06" />
        </pattern>
        <linearGradient id="map-fade">
          <stop stopColor="#c6bfa1" stopOpacity="0" />
          <stop offset="1" stopColor="#c6bfa1" stopOpacity=".1" />
        </linearGradient>
      </defs>
      <path d="M0 0h520v230H0z" fill="url(#map-grid)" />
      <path
        d="M20 228 64 140 123 157 170 98l79 49 83-65 118 51 61 95"
        stroke="currentColor"
        strokeOpacity=".09"
        strokeWidth="14"
      />
      <path
        d="m-5 195 90-34 65 12 61-48 72 14 72-47 79 19 88-37"
        stroke="currentColor"
        strokeOpacity=".28"
        strokeDasharray="4 6"
      />
      <path
        d="M349-10c-52 43-17 73-49 105s-26 71-61 91-4 34-18 54"
        stroke="#899f9b"
        strokeOpacity=".32"
        strokeWidth="11"
      />
      <path
        d="M349-10c-52 43-17 73-49 105s-26 71-61 91-4 34-18 54"
        stroke="#f1ecde"
        strokeWidth="2"
      />
      {[
        [65, 75],
        [90, 96],
        [112, 67],
        [135, 93],
        [81, 125],
        [157, 60],
        [420, 156],
        [445, 180],
        [402, 188],
        [467, 147],
        [384, 163],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} opacity=".42">
          <path d="m0-16-10 17h5l-9 12h28L5 1h5Z" fill="#7e8c75" />
          <path d="M0 9v11" stroke="#6d7965" />
        </g>
      ))}
      <g stroke="#85907b" strokeWidth="1.4" opacity=".6">
        <path d="m334 55 32-43 32 43m-44-26 12-17 13 18m-3 25 31-41 31 41m-42-26 11-15 13 19" />
        <path d="m180 201 17-22 17 22m-9 0 26-34 25 34" />
      </g>
      <g transform="translate(211 105)" stroke="#3e6555" strokeWidth="1.8">
        <path d="M-16 17V-9l16-12L16-9v26Zm8 0V0h16v17M-21-7 0-25 21-7" />
        <path d="M-3-20v-15l17 5-17 5" />
        <circle cy="6" r="34" strokeDasharray="2 5" strokeOpacity=".4" />
      </g>
      <g transform="translate(403 69)" stroke="#a07b4e" strokeWidth="1.4">
        <path d="m-17 13 8-22h18l8 22ZM-8 13V-1H8v14M-10-7 0-20 11-7" />
        <circle r="29" strokeDasharray="3 6" strokeOpacity=".5" />
      </g>
      <text
        x="211"
        y="161"
        textAnchor="middle"
        fontSize="10"
        fill="#3e6555"
        letterSpacing="2"
      >
        SILVERBRANCH
      </text>
      <text
        x="402"
        y="114"
        textAnchor="middle"
        fontSize="9"
        fill="#a07b4e"
        letterSpacing="1.5"
      >
        EMBERFALL
      </text>
      <text x="69" y="44" fontSize="9" fill="#77816e" letterSpacing="2">
        WILLOWMERE
      </text>
      <g transform="translate(472 35)" stroke="#9f9a83" strokeWidth="1">
        <path d="M0-17v34M-10 0h20m-14-10 8 20m-8 0 8-20" />
        <text x="-3" y="-21" fontSize="8" fill="#9f9a83" stroke="none">
          N
        </text>
      </g>
    </svg>
  );
}
