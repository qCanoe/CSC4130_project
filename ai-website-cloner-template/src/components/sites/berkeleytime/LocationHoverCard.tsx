"use client";

import { useState } from "react";
import { HoverTooltip } from "./HoverTooltip";
import { ArrowRightIcon, InfoCircleIcon } from "./icons";

interface LocationHoverCardProps {
  location: string;
  className?: string;
}

const BUILDING_MAPS: Record<string, { label: string; mapsUrl: string; pinX: number; pinY: number }> = {
  "Wheeler Hall": {
    label: "Wheeler Hall",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Wheeler+Hall+UC+Berkeley",
    pinX: 155,
    pinY: 96,
  },
  "Dwinelle Hall": {
    label: "Dwinelle Hall",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Dwinelle+Hall+UC+Berkeley",
    pinX: 132,
    pinY: 102,
  },
  "Pimentel Hall": {
    label: "Pimentel Hall",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Pimentel+Hall+UC+Berkeley",
    pinX: 192,
    pinY: 74,
  },
  "Soda Hall": {
    label: "Soda Hall",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Soda+Hall+UC+Berkeley",
    pinX: 182,
    pinY: 56,
  },
  "Evans Hall": {
    label: "Evans Hall",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Evans+Hall+UC+Berkeley",
    pinX: 176,
    pinY: 78,
  },
  "Valley Life Sciences Building": {
    label: "Valley Life Sciences Building",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Valley+Life+Sciences+Building+UC+Berkeley",
    pinX: 112,
    pinY: 92,
  },
  "Social Sciences Building": {
    label: "Social Sciences Building",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Social+Sciences+Building+UC+Berkeley",
    pinX: 168,
    pinY: 112,
  },
};

function resolveBuilding(location: string) {
  const match = Object.keys(BUILDING_MAPS).find((b) =>
    location.toLowerCase().startsWith(b.toLowerCase())
  );
  if (match) return BUILDING_MAPS[match];
  return {
    label: location,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location} UC Berkeley`)}`,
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
              {showAttrib && <span className="pr-0.5">UC Berkeley Campus Map</span>}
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
