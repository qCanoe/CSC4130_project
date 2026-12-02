"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AnalyticsEnrollmentPoint,
  ComputedEnrollmentSeries,
} from "@/lib/berkeleytime/analytics-utils";
import {
  formatDayTime,
  formatEnrollmentTimestamp,
} from "@/lib/berkeleytime/analytics-utils";
import { TrendArrowIcon } from "./icons";

interface EnrollmentMultiChartProps {
  series: ComputedEnrollmentSeries[];
  focusedId: string | null;
  showPhases: boolean;
  sameSemester: boolean;
  showAsCount: boolean;
}

const PHASE_LINES = [
  { day: 21, label: "Phase 1 - Continuing Students" },
  { day: 103, label: "Phase 1 - New Freshman Students" },
  { day: 107, label: "Phase 2 - Continuing Students" },
  { day: 135, label: "Adjustment - All Students" },
] as const;

interface CapacityMarkerItem {
  key: string;
  seriesId: string;
  color: string;
  point: AnalyticsEnrollmentPoint;
  prevSeats: number;
  pctDelta: number;
}

function getValueAtDay(
  history: AnalyticsEnrollmentPoint[],
  targetDay: number
): AnalyticsEnrollmentPoint | null {
  if (history.length === 0) return null;
  if (targetDay <= history[0].day) return history[0];
  if (targetDay >= history[history.length - 1].day) {
    return history[history.length - 1];
  }
  // Step-after lookup: last point with day <= targetDay
  let lo = 0;
  let hi = history.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (history[mid].day <= targetDay) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return history[lo];
}

export function EnrollmentMultiChart({
  series,
  focusedId,
  showPhases,
  sameSemester,
  showAsCount,
}: EnrollmentMultiChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({ w: 1120, h: 495 });
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState<number>(200);
  const [hoveredCapKey, setHoveredCapKey] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        setBoxSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Determine X and Y domains across all active series
  const { maxDay, yMax, yTicks, xTicks } = useMemo(() => {
    let mDay = 70;
    let peakVal = showAsCount ? 200 : 100;

    for (const s of series) {
      for (const pt of s.history) {
        if (pt.day > mDay) mDay = pt.day;
        const v = showAsCount ? pt.enrolled : pt.pct;
        if (v > peakVal) peakVal = v;
      }
    }

    const domainMaxDay = Math.max(70, Math.ceil(mDay));
    const ticksX = [
      1,
      Math.round(domainMaxDay * 0.25),
      Math.round(domainMaxDay * 0.5),
      Math.round(domainMaxDay * 0.75),
      domainMaxDay,
    ];

    if (showAsCount) {
      const rawStep = peakVal / 4;
      const mag = Math.pow(10, Math.floor(Math.log10(Math.max(10, rawStep))));
      const niceStep = Math.ceil(rawStep / (mag / 2)) * (mag / 2);
      const top = Math.max(40, niceStep * 4);
      return {
        maxDay: domainMaxDay,
        yMax: top,
        yTicks: [0, niceStep, niceStep * 2, niceStep * 3, top],
        xTicks: ticksX,
      };
    }

    const topPct = peakVal > 120 ? Math.ceil(peakVal / 30) * 30 : 120;
    const stepPct = topPct / 4;
    return {
      maxDay: domainMaxDay,
      yMax: topPct,
      yTicks: [0, stepPct, stepPct * 2, stepPct * 3, topPct],
      xTicks: ticksX,
    };
  }, [series, showAsCount]);

  // Responsive SVG coordinate system matching exact container width & height (no aspect distortion)
  const svgW = boxSize.w;
  const svgH = boxSize.h;
  const padLeft = 56;
  const padRight = 22;
  const padTop = 18;
  const padBottom = 36;
  const plotW = Math.max(100, svgW - padLeft - padRight);
  const plotH = Math.max(100, svgH - padTop - padBottom);

  const toX = (day: number) =>
    padLeft + ((Math.max(1, day) - 1) / Math.max(1, maxDay - 1)) * plotW;
  const toY = (val: number) =>
    padTop + plotH - (Math.min(yMax, Math.max(0, val)) / Math.max(1, yMax)) * plotH;

  // Build step-after SVG path per series + extract capacity markers
  const preparedSeries = useMemo(() => {
    return series.map((s) => {
      const segs: string[] = [];
      const markers: CapacityMarkerItem[] = [];

      s.history.forEach((pt, idx) => {
        const val = showAsCount ? pt.enrolled : pt.pct;
        const x = toX(pt.day);
        const y = toY(val);
        if (idx === 0) {
          segs.push(`M ${x.toFixed(1)} ${y.toFixed(1)}`);
        } else {
          const prevVal = showAsCount
            ? s.history[idx - 1].enrolled
            : s.history[idx - 1].pct;
          const prevY = toY(prevVal);
          segs.push(`L ${x.toFixed(1)} ${prevY.toFixed(1)}`);
          segs.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
        }

        if (pt.capacityDelta !== 0) {
          const prevSeats = pt.maxEnroll - pt.capacityDelta;
          const pctDelta =
            prevSeats > 0 ? Math.round((pt.capacityDelta / prevSeats) * 100) : 0;
          markers.push({
            key: `${s.id}-cap-${idx}`,
            seriesId: s.id,
            color: s.color,
            point: pt,
            prevSeats,
            pctDelta,
          });
        }
      });

      return {
        series: s,
        pathD: segs.join(" "),
        markers: markers.slice(0, 2), // Keep primary prominent updates clean on curve
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, maxDay, yMax, showAsCount, svgW, svgH]);

  const allMarkers = useMemo(
    () => preparedSeries.flatMap((p) => p.markers),
    [preparedSeries]
  );

  const activeCapMarker = useMemo(
    () => allMarkers.find((m) => m.key === hoveredCapKey) ?? null,
    [allMarkers, hoveredCapKey]
  );

  // Compute hovered point per series when moving across the plot
  const hoverSnapshot = useMemo(() => {
    if (hoverDay === null || activeCapMarker) return null;
    const rows = series.map((s) => {
      const pt = getValueAtDay(s.history, hoverDay);
      const val = pt ? (showAsCount ? pt.enrolled : pt.pct) : 0;
      return {
        series: s,
        point: pt,
        val,
      };
    });

    const singleTimestamp =
      series.length === 1 && rows[0]?.point
        ? formatEnrollmentTimestamp(rows[0].point.ts)
        : formatDayTime(hoverDay);

    return {
      header: singleTimestamp,
      x: toX(hoverDay),
      rows,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoverDay, activeCapMarker, series, showAsCount, maxDay, svgW]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (activeCapMarker) return;
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const relY = e.clientY - rect.top;
    setPointerY(relY);

    if (relX < padLeft || relX > svgW - padRight) {
      setHoverDay(null);
      return;
    }
    const ratio = (relX - padLeft) / plotW;
    const day = 1 + ratio * Math.max(1, maxDay - 1);
    setHoverDay(day);
  };

  const renderPhases = showPhases && sameSemester;

  // Tooltip horizontal placement (flip left near right edge)
  const tooltipXRatio = hoverSnapshot ? hoverSnapshot.x / svgW : 0.5;
  const flipLineTooltipLeft = tooltipXRatio > 0.68;

  return (
    <div
      ref={containerRef}
      data-capacity-change-active={activeCapMarker ? "true" : undefined}
      className="relative w-full h-[495px] max-[1000px]:h-[400px] max-[640px]:h-[320px] select-none"
      onMouseLeave={() => {
        setHoverDay(null);
        setHoveredCapKey(null);
      }}
    >
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="h-full w-full overflow-visible"
        role="img"
        aria-label="Course enrollment trends chart"
        onMouseMove={handleMouseMove}
      >
        <defs>
          {series.map((s, idx) => (
            <linearGradient
              key={`grad-${s.id}`}
              id={`bt-enroll-grad-${idx}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={s.color} stopOpacity={1} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.68} />
            </linearGradient>
          ))}
        </defs>

        {/* Horizontal Solid Gridlines + Y-axis Labels (clean Recharts look: no axis spines) */}
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={svgW - padRight}
                y1={y}
                y2={y}
                stroke="var(--border-color)"
              />
              <text
                x={padLeft - 12}
                y={y + 4}
                textAnchor="end"
                fill="var(--paragraph-color)"
                fontSize={12}
              >
                {showAsCount ? Math.round(tick).toLocaleString() : `${Math.round(tick)}%`}
              </text>
            </g>
          );
        })}

        {/* Vertical Dashed Phase Reference Lines (only when single semester & Show phases ON) */}
        {renderPhases &&
          PHASE_LINES.map((phase) => {
            if (phase.day > maxDay) return null;
            const x = toX(phase.day);
            return (
              <g key={phase.label} className="bt-anim-fade">
                <line
                  x1={x}
                  x2={x}
                  y1={padTop}
                  y2={padTop + plotH}
                  stroke="var(--label-color)"
                  strokeDasharray="4 4"
                  strokeOpacity={0.75}
                />
                <text
                  x={x + 13}
                  y={padTop + plotH - 12}
                  transform={`rotate(-90 ${x + 13} ${padTop + plotH - 12})`}
                  fill="var(--paragraph-color)"
                  stroke="var(--background-color)"
                  strokeWidth={3.5}
                  paintOrder="stroke"
                  fontSize={11}
                  opacity={0.92}
                >
                  {phase.label}
                </text>
              </g>
            );
          })}

        {/* X-Axis Day Labels */}
        {xTicks.map((day) => {
          const x = toX(day);
          return (
            <text
              key={day}
              x={x}
              y={padTop + plotH + 24}
              textAnchor="middle"
              fill="var(--paragraph-color)"
              fontSize={12}
            >
              Day {day}
            </text>
          );
        })}

        {/* Multi-Series Step Curves */}
        {preparedSeries.map(({ series: s, pathD }, idx) => {
          const isDimmed = focusedId !== null && focusedId !== s.id;
          return (
            <path
              key={s.id}
              d={pathD}
              fill="none"
              stroke={`url(#bt-enroll-grad-${idx})`}
              strokeWidth={2.2}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={isDimmed ? 0.22 : 1}
              className="pointer-events-none transition-opacity duration-150 ease-out"
            />
          );
        })}

        {/* Hover Vertical Guide Line + Active Dots (hidden when hovering a capacity marker) */}
        {hoverSnapshot && !activeCapMarker && (
          <g className="pointer-events-none">
            <line
              x1={hoverSnapshot.x}
              x2={hoverSnapshot.x}
              y1={padTop}
              y2={padTop + plotH}
              stroke="var(--border-color)"
              strokeWidth={1.25}
            />
            {hoverSnapshot.rows.map(({ series: s, val }) => {
              const isDimmed = focusedId !== null && focusedId !== s.id;
              return (
                <circle
                  key={`dot-${s.id}`}
                  cx={hoverSnapshot.x}
                  cy={toY(val)}
                  r={4.5}
                  fill={s.color}
                  stroke="var(--background-color)"
                  strokeWidth={2}
                  opacity={isDimmed ? 0.25 : 1}
                />
              );
            })}
          </g>
        )}

        {/* On-Curve Circular Capacity-Change Markers */}
        {preparedSeries.map(({ series: s, markers }) => {
          const isDimmed = focusedId !== null && focusedId !== s.id;
          if (isDimmed) return null;
          return markers.map((m) => {
            const val = showAsCount ? m.point.enrolled : m.point.pct;
            const cx = toX(m.point.day);
            const cy = toY(val);
            const isIncrease = m.point.capacityDelta > 0;
            const isCapHovered = hoveredCapKey === m.key;

            return (
              <g
                key={m.key}
                transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}
                className="cursor-pointer"
                onMouseEnter={(e) => {
                  e.stopPropagation();
                  setHoveredCapKey(m.key);
                }}
                onMouseLeave={() => setHoveredCapKey(null)}
              >
                <g
                  style={{
                    transform: isCapHovered ? "scale(1.15)" : "scale(1)",
                    transition: "transform 150ms ease-out",
                    transformOrigin: "0px 0px",
                  }}
                >
                  {/* Outer ring matching live background + subtle border */}
                  <circle
                    r={14.5}
                    fill="var(--background-color)"
                    stroke="var(--border-color)"
                    strokeWidth={1}
                  />
                  {/* Colored filled badge circle */}
                  <circle r={11.2} fill={m.color} />
                  {/* Crisp white up/down arrow glyph inside circle */}
                  <path
                    d={
                      isIncrease
                        ? "M0 4.6V-4.6M-3.8 -0.8L0 -4.6L3.8 -0.8"
                        : "M0 -4.6V4.6M-3.8 0.8L0 4.6L3.8 0.8"
                    }
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            );
          });
        })}
      </svg>

      {/* Line Hover Tooltip Card matching live _tooltipCard_mgfvy_73 */}
      {hoverSnapshot && !activeCapMarker && (
        <div
          className="bt-anim-fade pointer-events-none absolute top-0 left-0 z-20 min-w-[180px] max-w-[350px] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
          style={{
            left: `${tooltipXRatio * 100}%`,
            transform: `translate(${flipLineTooltipLeft ? "calc(-100% - 14px)" : "14px"}, ${Math.max(20, Math.min(310, pointerY - 24))}px)`,
            transition:
              "left 160ms cubic-bezier(0.22, 1, 0.36, 1), transform 160ms cubic-bezier(0.22, 1, 0.36, 1)",
            boxShadow: "var(--tooltip-shadow)",
          }}
        >
          <div className="border-b border-[var(--border-color)] px-3 py-2 text-[14px] font-medium leading-[1.2] tabular-nums text-[var(--heading-color)]">
            {hoverSnapshot.header}
          </div>
          <div className="flex flex-col gap-[10px] p-3 leading-[1.3]">
            {hoverSnapshot.rows.map(({ series: s, val }) => (
              <div
                key={`tip-${s.id}`}
                className="flex items-center justify-between gap-4 text-[14px]"
              >
                <span className="flex items-center gap-2 text-[var(--heading-color)]">
                  <span
                    className="h-2 w-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: s.color }}
                  />
                  <span>{s.course.code}</span>
                </span>
                <span className="font-medium tabular-nums text-[var(--heading-color)]">
                  {showAsCount
                    ? Math.round(val).toLocaleString()
                    : `${val.toFixed(1)}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Capacity Change Marker Tooltip matching live _capacityTooltipCard_d3qt3_23 */}
      {activeCapMarker && (() => {
        const val = showAsCount
          ? activeCapMarker.point.enrolled
          : activeCapMarker.point.pct;
        const leftPct = (toX(activeCapMarker.point.day) / svgW) * 100;
        const topPct = (toY(val) / svgH) * 100;
        const isInc = activeCapMarker.point.capacityDelta > 0;
        const flipLeft = leftPct > 68;
        const placeAbove = topPct > 65;

        return (
          <div
            className="bt-anim-fade pointer-events-none absolute z-30 w-fit max-w-[280px] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              transform: `translate(${flipLeft ? "calc(-100% - 16px)" : "16px"}, ${placeAbove ? "calc(-100% - 12px)" : "14px"})`,
              boxShadow: "var(--tooltip-shadow)",
            }}
          >
            <div className="border-b border-[var(--border-color)] px-[10px] py-2 text-[14px] font-medium leading-[1.2] text-[var(--heading-color)]">
              Seating capacity update
            </div>
            <div className="flex flex-col gap-[2px] p-[10px] leading-[1.5]">
              <div
                className={`inline-flex items-center gap-1.5 text-[14px] leading-[1.2] whitespace-nowrap tabular-nums ${
                  isInc
                    ? "text-[var(--green-500)]"
                    : "text-[var(--red-500)]"
                }`}
              >
                <TrendArrowIcon up={isInc} size={14} className="shrink-0" />
                <span>
                  {isInc ? "+" : ""}
                  {activeCapMarker.point.capacityDelta} seats (
                  {activeCapMarker.pctDelta > 0 ? "+" : ""}
                  {activeCapMarker.pctDelta}%)
                </span>
              </div>
              <div className="pl-5 text-[14px] tabular-nums text-[var(--paragraph-color)]">
                {activeCapMarker.prevSeats.toLocaleString()} →{" "}
                {activeCapMarker.point.maxEnroll.toLocaleString()} seats
              </div>
              <div className="pl-5 text-[14px] tabular-nums text-[var(--paragraph-color)]">
                {formatEnrollmentTimestamp(activeCapMarker.point.ts)}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
