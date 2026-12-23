import React from "react";

// Original riverfront illustration. All geometry is deterministic between renders.
export default function Sky({ night }) {
  const rand = (i) => Math.abs(Math.sin(i * 345.31));
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const ink = night ? "#131e51" : "#235091";
  return (
    <svg
      className="sky"
      viewBox="0 0 800 320"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor={night ? "#172968" : "#378dec"} />
          <stop offset=".53" stopColor={night ? "#655ca9" : "#8ad5ff"} />
          <stop offset=".81" stopColor={night ? "#f39a94" : "#ffe6ad"} />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor={night ? "#9674a3" : "#83c7ed"} />
          <stop offset="1" stopColor={night ? "#233679" : "#327ac5"} />
        </linearGradient>
        <g id="spire">
          <path d="M-5 0V-59h-3v-4h4v-10q4-11 8 0v10h4v4H5V0Z" />
          <path d="M0-76v-8" stroke="currentColor" />
        </g>
        <g id="dome">
          <path d="M-31 0V-42h-4v-4h7v-7C-37-82-8-83 0-102C8-83 37-82 28-53v7h7v4h-4V0Z" />
          <path d="M0-98v-15" stroke="currentColor" strokeWidth="2" />
          {repeat(5, (i) => (
            <path
              key={i}
              transform={"translate(" + (i * 12 - 24) + " 0)"}
              fill="#ffce80"
              opacity={i % 3 ? ".8" : ".4"}
              d="M-3-8v-20l3-5 3 5v20z"
            />
          ))}
        </g>
        <g id="palace">
          <rect x="-109" y="-33" width="218" height="34" />
          <use href="#dome" transform="translate(0 -12) scale(1.19)" />
          {[-1, 1].map((s) => (
            <g key={s} transform={"scale(" + s + " 1)"}>
              <use href="#dome" transform="translate(68 -16) scale(.69)" />
              <use href="#spire" transform="translate(108 0) scale(1.36)" />
              <use href="#spire" transform="translate(43 -18)" />
              {repeat(7, (i) => (
                <rect
                  key={i}
                  x={40 + i * 9}
                  y="-24"
                  width="4"
                  height="12"
                  rx="2"
                  fill="#ffcc81"
                  opacity=".78"
                />
              ))}
            </g>
          ))}
        </g>
      </defs>
      <rect width="800" height="320" fill="url(#sky)" />
      {night &&
        repeat(76, (i) => (
          <circle
            key={i}
            cx={rand(i) * 800}
            cy={rand(i + 87) * 145}
            r={i % 5 ? 0.8 : 1.5}
            fill="white"
            opacity={rand(i + 4)}
          />
        ))}
      {[68, 51, 36].map((r, i) => (
        <circle
          key={r}
          cx="456"
          cy="97"
          r={r}
          fill="#fff3c8"
          opacity={[0.06, 0.1, 1][i]}
        />
      ))}
      {repeat(9, (i) => (
        <path
          key={i}
          transform={
            "translate(" +
            [310, 535, 544, 324, 391, 747, 368, 520, 503][i] +
            " " +
            [117, 74, 89, 93, 133, 55, 121, 65, 81][i] +
            ") scale(" +
            (0.5 + rand(i)) +
            ")"
          }
          d="M-7-3Q-2-3 0 0Q3-4 7-4"
          fill="none"
          stroke={ink}
          strokeWidth="1.6"
        />
      ))}
      <g fill={ink} opacity=".36">
        {repeat(92, (i) => (
          <rect
            key={i}
            x={i * 9}
            y={188 + rand(i) * 45}
            width="14"
            height="70"
          />
        ))}
        <use href="#palace" transform="translate(330 236) scale(.52)" />
      </g>
      <rect y="245" width="800" height="75" fill="url(#water)" />
      {repeat(100, (i) => (
        <rect
          key={i}
          x={i % 2 ? 456 + Math.sin(i) * i * 0.62 : rand(i) * 800}
          y={245 + rand(i + 2) * 75}
          width={rand(i + 3) * 40}
          height="1.7"
          rx="1"
          fill={i % 2 ? "#ffd29d" : "white"}
          opacity={i % 2 ? ".4" : ".22"}
        />
      ))}
      <g fill={ink} color={ink}>
        <use href="#palace" transform="translate(643 242) scale(1.21)" />
        <path d="M800 162l-20 14v40h-44v20H512v6h-37v6h60v6h49v7h43v6h173Z" />
        {repeat(20, (i) => (
          <circle
            key={i}
            cx={485 + i * 17}
            cy={240 + i * 0.36}
            r={rand(i) * 13 + 4}
          />
        ))}
        <path d="M353 275q37 6 76-3l-10 10h-53zM370 274q4-18 32-11l6 11z" />
        <path stroke={ink} strokeWidth="2" d="M409 266l20 19" />
      </g>
    </svg>
  );
}
