"use client";

import { useState } from "react";
import { HoverTooltip } from "./HoverTooltip";
import { ArrowRightIcon, InfoCircleIcon } from "./icons";

interface LocationHoverCardProps {
  location: string;
  className?: string;
}

const BUILDING_MAPS: Record<string, { label: string; mapsUrl: string; pinX: number; pinY: number }> = {
  "Teaching Building A": {
    label: "Teaching Building A (TA)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Teaching+Building+A",
    pinX: 118,
    pinY: 96,
  },
  "Teaching Building B": {
    label: "Teaching Building B (TB)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Teaching+Building+B",
    pinX: 146,
    pinY: 88,
  },
  "Teaching Building C": {
    label: "Teaching Building C (TC)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Teaching+Building+C",
    pinX: 174,
    pinY: 94,
  },
  "Teaching Building D": {
    label: "Teaching Building D (TD)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Teaching+Building+D",
    pinX: 196,
    pinY: 78,
  },
  "Zhi Xin Building": {
    label: "Zhi Xin Building (ZX)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Zhi+Xin+Building",
    pinX: 155,
    pinY: 118,
  },
  "Teaching Complex A": {
    label: "Teaching Complex A (TxA)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Teaching+Complex",
    pinX: 102,
    pinY: 112,
  },
  "Teaching Complex B": {
    label: "Teaching Complex B (TxB)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Teaching+Complex",
    pinX: 128,
    pinY: 118,
  },
  "Research Building A": {
    label: "Research Building A (RA)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Research+Building",
    pinX: 184,
    pinY: 56,
  },
  "Research Building B": {
    label: "Research Building B (RB)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Research+Building",
    pinX: 212,
    pinY: 62,
  },
  "Daoyuan Building": {
    label: "Daoyuan Building (DY)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Daoyuan+Building",
    pinX: 132,
    pinY: 64,
  },
  "University Library": {
    label: "University Library (LIB)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Library",
    pinX: 156,
    pinY: 78,
  },
  "School of Medicine Building": {
    label: "School of Medicine Building (MED)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+School+of+Medicine",
    pinX: 242,
    pinY: 88,
  },
  "Conservatory of Music": {
    label: "Conservatory of Music (MUS)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+School+of+Music",
    pinX: 68,
    pinY: 102,
  },
  "Sports Complex": {
    label: "Sports Complex (SC)",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Chinese+University+of+Hong+Kong+Shenzhen+Sports+Complex",
    pinX: 84,
    pinY: 142,
  },
};

function resolveBuilding(location: string) {
  const match = Object.keys(BUILDING_MAPS).find((b) =>
    location.toLowerCase().startsWith(b.toLowerCase())
  );
  if (match) return BUILDING_MAPS[match];
  return {
    label: location,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location} CUHK Shenzhen`)}`,
    pinX: 155,
    pinY: 92,
  };
}

export function LocationHoverCard({ location, className = "" }: LocationHoverCardProps) {
  const [showAttrib, setShowAttrib] = useState(false);
  const info = resolveBuilding(location);

  return (
    <HoverTooltip
      interactive
      align="start"
      openDelay={240}
      closeDelay={180}
      maxWidth={320}
      content={
        <div className="w-[310px] overflow-hidden rounded-[6px]">
          {/* Header Row matching live LocationHoverCard */}
          <div className="flex items-center justify-between border-b border-[var(--border-color)] px-3.5 py-2.5">
            <span className="text-[13px] font-semibold text-[var(--heading-color)]">
              Class Location
            </span>
            <a
              href={info.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--blue-500)] no-underline hover:text-[var(--blue-hover)]"
            >
              <span>Google Maps</span>
              <ArrowRightIcon size={12} />
            </a>
          </div>

          {/* Vector Campus Mini-Map Preview */}
          <div className="relative h-[185px] w-full overflow-hidden bg-[var(--bt-map-bg)]">
            <svg
              viewBox="0 0 310 185"
              className="h-full w-full"
              role="img"
              aria-label={`Campus map preview for ${info.label}`}
            >
              {/* Campus green spaces */}
              <path
                d="M15 20 L115 15 L125 65 L30 78 Z"
                fill="var(--bt-map-park)"
                opacity={0.75}
              />
              <path
                d="M180 120 L295 112 L300 175 L170 178 Z"
                fill="var(--bt-map-park)"
                opacity={0.6}
              />
              <ellipse cx="155" cy="64" rx="48" ry="22" fill="var(--bt-map-park)" opacity={0.65} />

              {/* Campus paths & roads */}
              <path
                d="M0 44 Q110 38 220 46 T310 38"
                fill="none"
                stroke="var(--bt-map-road)"
                strokeWidth={7}
              />
              <path
                d="M0 132 Q130 124 235 138 T310 130"
                fill="none"
                stroke="var(--bt-map-road)"
                strokeWidth={7}
              />
              <path
                d="M84 0 L92 185 M204 0 L196 185 M144 25 L148 165"
                fill="none"
                stroke="var(--bt-map-road)"
                strokeWidth={5}
              />

              {/* Subtle campus building footprints */}
              <rect x="106" y="74" width="32" height="22" rx="3" fill="var(--bt-map-building)" />
              <rect x="142" y="84" width="28" height="24" rx="3" fill="var(--bt-map-building)" />
              <rect x="176" y="66" width="26" height="20" rx="3" fill="var(--bt-map-building)" />
              <rect x="52" y="92" width="30" height="24" rx="3" fill="var(--bt-map-building)" />
              <rect x="218" y="84" width="34" height="22" rx="3" fill="var(--bt-map-building)" />

              {/* Pin shadow */}
              <ellipse
                cx={info.pinX}
                cy={info.pinY + 14}
                rx="9"
                ry="3.5"
                fill="rgb(0 0 0 / 18%)"
              />

              {/* Interactive blue drop-pin marker (matching step_179_shot_1) */}
              <g transform={`translate(${info.pinX}, ${info.pinY})`}>
                <path
                  d="M0 -18 C-7.5 -18 -13 -12.5 -13 -5 C-13 4.5 0 14 0 14 C0 14 13 4.5 13 -5 C13 -12.5 7.5 -18 0 -18 Z"
                  fill="var(--blue-500)"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
                <circle cx="0" cy="-5.5" r="4" fill="#ffffff" />
              </g>
            </svg>

            {/* Building name chip */}
            <div className="pointer-events-none absolute left-2.5 bottom-2.5 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)]/95 px-2 py-0.5 text-[11px] font-medium text-[var(--heading-color)] shadow-xs">
              {location}
            </div>

            {/* Bottom-right attribution button (matching live maplibregl-ctrl-attrib) */}
            <button
              type="button"
              aria-label="Toggle map attribution"
              onClick={() => setShowAttrib((v) => !v)}
              className="absolute right-2.5 bottom-2.5 inline-flex h-5 items-center gap-1 rounded-full bg-[var(--foreground-color)]/90 px-1.5 text-[10px] text-[var(--paragraph-color)] shadow-xs hover:text-[var(--heading-color)] cursor-pointer"
            >
              {showAttrib && <span className="pr-0.5">CUHK-SZ Campus Map</span>}
              <InfoCircleIcon size={12} />
            </button>
          </div>
        </div>
      }
    >
      <a
        href={info.mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`text-[var(--blue-500)] no-underline hover:text-[var(--blue-hover)] ${className}`}
      >
        {location}
      </a>
    </HoverTooltip>
  );
}
