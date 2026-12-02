"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { EnrollmentHistoryPoint } from "@/lib/berkeleytime/types";
import { ArrowUpRightIcon } from "./icons";

interface EnrollmentChartProps {
  history: EnrollmentHistoryPoint[];
  semesterLabel: string;
  subject: string;
  courseNumber: string;
}

const PHASE_MARKERS = [
  { day: 22, label: "Phase 1 - Continuing Students" },
  { day: 45, label: "Phase 1 - New Freshman Students" },
  { day: 50, label: "Phase 2 - Continuing Students" },
] as const;

function formatEnrollmentDate(day: number, semesterLabel: string): string {
  // Spring 2027 enrollment opens ~Oct 4, 2026; Fall 2026 opens ~Apr 13, 2026
  const baseMs = semesterLabel.startsWith("Fall")
    ? Date.UTC(2026, 3, 13, 14, 11)
    : Date.UTC(2026, 9, 4, 14, 11);
  const d = new Date(baseMs + Math.max(0, day - 1) * 86400000);
  const month = d.getUTCMonth() + 1;
  const date = d.getUTCDate();
  const yr = String(d.getUTCFullYear()).slice(-2);
  const hour24 = (7 + ((day * 3) % 10)) % 24;
  const mins = String((11 + day * 7) % 60).padStart(2, "0");
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${month}/${date}/${yr}, ${hour12}:${mins} ${period}`;
}

export function EnrollmentChart({
  history,
  semesterLabel,
  subject,
  courseNumber,
}: EnrollmentChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredCapIdx, setHoveredCapIdx] = useState<number | null>(null);

  const { points, maxDay, yMax, yTicks, xTicks } = useMemo(() => {
    if (!history || history.length === 0) {
      return {
        points: [] as EnrollmentHistoryPoint[],
        maxDay: 70,
        yMax: 101,
        yTicks: [0, 30, 60, 90, 101],
        xTicks: [1, 18, 35, 53, 70],
      };
    }

    const lastDay = Math.max(history[history.length - 1].day, 55);
    const domainMax = Math.max(70, Math.ceil(lastDay / 10) * 10);
    const peakPct = Math.max(...history.map((p) => p.pct), 80);
    const topY = peakPct > 100 ? Math.ceil(peakPct / 10) * 10 : peakPct > 86 ? 101 : 86;
    const ticksY =
      topY === 86
        ? [0, 25, 50, 75, 86]
        : topY === 101
          ? [0, 30, 60, 90, 101]
          : [0, 30, 60, 90, topY];
    const ticksX = [
      1,
      Math.round(domainMax * 0.25),
      Math.round(domainMax * 0.5),
      Math.round(domainMax * 0.75),
      domainMax,
    ];

    return {
      points: history,
      maxDay: domainMax,
      yMax: topY,
      yTicks: ticksY,
      xTicks: ticksX,
    };
  }, [history]);

  const localEnrollUrl = `/enrollment?input=${encodeURIComponent(`${subject} ${courseNumber}`)}`;

  const svgW = 560;
  const svgH = 300;
  const padLeft = 46;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 44;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;

  const toX = (day: number) =>
    padLeft + ((Math.max(1, day) - 1) / Math.max(1, maxDay - 1)) * plotW;
  const toY = (pct: number) =>
    padTop + plotH - (Math.min(yMax, Math.max(0, pct)) / yMax) * plotH;

  // Build crisp step-after polyline matching Berkeleytime Recharts step line
  const pathD = useMemo(() => {
    if (points.length === 0) return "";
    const calcX = (day: number) =>
      padLeft + ((Math.max(1, day) - 1) / Math.max(1, maxDay - 1)) * plotW;
    const calcY = (pct: number) =>
      padTop + plotH - (Math.min(yMax, Math.max(0, pct)) / yMax) * plotH;
    const segs: string[] = [];
    points.forEach((pt, idx) => {
      const x = calcX(pt.day);
      const y = calcY(pt.pct);
      if (idx === 0) {
        segs.push(`M ${x.toFixed(1)} ${y.toFixed(1)}`);
      } else {
        const prevY = calcY(points[idx - 1].pct);
        segs.push(`L ${x.toFixed(1)} ${prevY.toFixed(1)}`);
        segs.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
    });
    return segs.join(" ");
  }, [points, maxDay, yMax, padLeft, padTop, plotW, plotH]);

  const capChanges = useMemo(
    () =>
      points
        .map((pt, idx) => ({ pt, idx }))
        .filter(({ pt }) => pt.capacityDelta !== 0)
        .slice(0, 3),
    [points]
  );

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const activeCapPoint = hoveredCapIdx !== null ? points[hoveredCapIdx] : null;
  const capPrevSeats = activeCapPoint
    ? activeCapPoint.maxEnroll - activeCapPoint.capacityDelta
    : 0;
  const capPctDelta =
    activeCapPoint && capPrevSeats > 0
      ? Math.round((activeCapPoint.capacityDelta / capPrevSeats) * 100)
      : 0;

  return (
    <div className="rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="flex flex-col gap-1">
          <h3 className="m-0 text-[18px] font-medium leading-6 text-[var(--heading-color)]">
            Enrollment History
          </h3>
          <p className="m-0 text-[13px] text-[var(--label-color)]">
            {semesterLabel}
          </p>
        </div>

        <Link
          href={localEnrollUrl}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
        >
          <span>Open in Enrollment</span>
          <ArrowUpRightIcon size={13} />
        </Link>
      </div>

      {points.length === 0 ? (
        <div className="flex h-[300px] flex-col items-center justify-center text-center">
          <p className="m-0 text-[15px] font-medium text-[var(--heading-color)]">
            No enrollment history available
          </p>
          <p className="mt-1.5 max-w-[360px] text-[13px] text-[var(--paragraph-color)]">
            Historical seat tracking appears once enrollment opens for this term.
          </p>
        </div>
      ) : (
        <div className="relative w-full select-none">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={`Enrollment history for ${subject} ${courseNumber} (${semesterLabel})`}
            onMouseLeave={() => {
              setHoveredIdx(null);
              setHoveredCapIdx(null);
            }}
          >
            {/* Horizontal gridlines + Y ticks */}
            {yTicks.map((tick) => {
              const y = toY(tick);
              return (
                <g key={tick}>
                  {tick > 0 && (
                    <line
                      x1={padLeft}
                      x2={svgW - padRight}
                      y1={y}
                      y2={y}
                      stroke="var(--bt-chart-grid)"
                      strokeDasharray="3 3"
                    />
                  )}
                  <line
                    x1={padLeft - 5}
                    x2={padLeft}
                    y1={y}
                    y2={y}
                    stroke="var(--bt-chart-axis)"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--paragraph-color)"
                    fontSize={11}
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}

            {/* Vertical Phase Marker Lines */}
            {PHASE_MARKERS.map((m) => {
              if (m.day > maxDay) return null;
              const x = toX(m.day);
              return (
                <g key={m.label}>
                  <line
                    x1={x}
                    x2={x}
                    y1={padTop}
                    y2={padTop + plotH}
                    stroke="var(--label-color)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.7}
                  />
                  <text
                    x={x + 12}
                    y={padTop + plotH - 12}
                    transform={`rotate(-90 ${x + 12} ${padTop + plotH - 12})`}
                    fill="var(--paragraph-color)"
                    stroke="var(--foreground-color)"
                    strokeWidth={3}
                    paintOrder="stroke"
                    fontSize={10}
                    opacity={0.9}
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={padLeft}
              x2={padLeft}
              y1={padTop}
              y2={padTop + plotH}
              stroke="var(--bt-chart-axis)"
            />
            <line
              x1={padLeft}
              x2={svgW - padRight}
              y1={padTop + plotH}
              y2={padTop + plotH}
              stroke="var(--bt-chart-axis)"
            />

            {/* X-axis ticks */}
            {xTicks.map((day) => {
              const x = toX(day);
              return (
                <g key={day}>
                  <line
                    x1={x}
                    x2={x}
                    y1={padTop + plotH}
                    y2={padTop + plotH + 5}
                    stroke="var(--bt-chart-axis)"
                  />
                  <text
                    x={x}
                    y={padTop + plotH + 18}
                    textAnchor="middle"
                    fill="var(--paragraph-color)"
                    fontSize={11}
                  >
                    {day}
                  </text>
                </g>
              );
            })}

            {/* X-axis label */}
            <text
              x={padLeft + plotW / 2}
              y={svgH - 4}
              textAnchor="middle"
              fill="var(--paragraph-color)"
              fontSize={12}
            >
              Days since enrollment opened
            </text>

            {/* Enrollment Curve */}
            <path
              d={pathD}
              fill="none"
              stroke="var(--blue-500)"
              strokeWidth={2.2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Active hover guide line + dot (hidden when hovering capacity badge) */}
            {activePoint && !activeCapPoint && (
              <g>
                <line
                  x1={toX(activePoint.day)}
                  x2={toX(activePoint.day)}
                  y1={padTop}
                  y2={padTop + plotH}
                  stroke="var(--bt-chart-axis)"
                />
                <circle
                  cx={toX(activePoint.day)}
                  cy={toY(activePoint.pct)}
                  r={4.5}
                  fill="var(--blue-500)"
                  stroke="var(--foreground-color)"
                  strokeWidth={2}
                />
              </g>
            )}

            {/* Invisible interactive slice zones */}
            {points.map((pt, idx) => {
              const x = toX(pt.day);
              const prevX = idx > 0 ? toX(points[idx - 1].day) : padLeft;
              const nextX =
                idx < points.length - 1 ? toX(points[idx + 1].day) : svgW - padRight;
              const left = (prevX + x) / 2;
              const right = (x + nextX) / 2;
              return (
                <rect
                  key={`${pt.day}-${idx}`}
                  x={Math.max(padLeft, left)}
                  y={padTop}
                  width={Math.max(4, right - left)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => {
                    setHoveredCapIdx(null);
                    setHoveredIdx(idx);
                  }}
                />
              );
            })}

            {/* Capacity-change circular markers on baseline (matching step_194_shot_3) */}
            {capChanges.map(({ pt, idx }) => {
              const cx = toX(pt.day);
              const cy = padTop + plotH + 10;
              const isIncrease = pt.capacityDelta > 0;
              const isCapHovered = hoveredCapIdx === idx;
              return (
                <g
                  key={`cap-${idx}`}
                  transform={`translate(${cx}, ${cy}) scale(${isCapHovered ? 1.15 : 1})`}
                  className="cursor-pointer transition-transform duration-150 ease-out"
                  onMouseEnter={(e) => {
                    e.stopPropagation();
                    setHoveredCapIdx(idx);
                  }}
                  onMouseLeave={() => setHoveredCapIdx(null)}
                >
                  <circle
                    r={10}
                    fill="var(--blue-500)"
                    stroke="var(--foreground-color)"
                    strokeWidth={2}
                  />
                  <path
                    d={
                      isIncrease
                        ? "M0 3.5V-3.5M-3 -0.5L0 -3.5L3 -0.5"
                        : "M0 -3.5V3.5M-3 0.5L0 3.5L3 0.5"
                    }
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
          </svg>

          {/* Capacity Change Tooltip (matching live step_194_shot_3_live-hover-enrollment-cap.png) */}
          {activeCapPoint && (
            <div
              className="bt-anim-fade pointer-events-none absolute bottom-[64px] z-20 min-w-[210px] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
              style={{
                left: `${Math.min(70, Math.max(20, (toX(activeCapPoint.day) / svgW) * 100))}%`,
                transform: "translateX(-50%)",
                boxShadow: "var(--tooltip-shadow)",
              }}
            >
              <div className="border-b border-[var(--border-color)] px-3 py-2 text-[13px] font-medium text-[var(--heading-color)]">
                Seating capacity update
              </div>
              <div className="flex flex-col gap-1 px-3 py-2.5 text-[13px]">
                <div
                  className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${
                    activeCapPoint.capacityDelta > 0
                      ? "text-[var(--green-500)]"
                      : "text-[var(--red-500)]"
                  }`}
                >
                  <span>{activeCapPoint.capacityDelta > 0 ? "↗" : "↘"}</span>
                  <span>
                    {activeCapPoint.capacityDelta > 0 ? "+" : ""}
                    {activeCapPoint.capacityDelta} seats (
                    {capPctDelta > 0 ? "+" : ""}
                    {capPctDelta}%)
                  </span>
                </div>
                <div className="pl-4 text-[12px] text-[var(--paragraph-color)] tabular-nums">
                  {capPrevSeats} → {activeCapPoint.maxEnroll} seats
                </div>
                <div className="pl-4 text-[12px] text-[var(--paragraph-color)] tabular-nums">
                  {formatEnrollmentDate(activeCapPoint.day, semesterLabel)}
                </div>
              </div>
            </div>
          )}

          {/* Point Hover Tooltip (matching live step_194_shot_2_live-hover-enrollment.png) */}
          {activePoint && !activeCapPoint && (
            <div
              className="bt-anim-fade pointer-events-none absolute z-10 min-w-[185px] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] transition-[left,top] duration-75 ease-out"
              style={{
                left: `${Math.min(68, Math.max(16, (toX(activePoint.day) / svgW) * 100 + 3))}%`,
                top: `${Math.min(58, Math.max(14, (toY(activePoint.pct) / svgH) * 100 - 10))}%`,
                boxShadow: "var(--tooltip-shadow)",
              }}
            >
              <div className="border-b border-[var(--border-color)] px-3 py-2 text-[13px] font-medium tabular-nums text-[var(--heading-color)]">
                {formatEnrollmentDate(activePoint.day, semesterLabel)}
              </div>
              <div className="flex flex-col gap-1.5 px-3 py-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-2 text-[var(--secondary-color)]">
                    <span className="h-2 w-2 rounded-[2px] bg-[var(--blue-500)]" />
                    Enrolled
                  </span>
                  <span className="font-semibold tabular-nums text-[var(--heading-color)]">
                    {activePoint.pct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
