"use client";

import { useMemo, useRef, useState } from "react";
import type { ComputedGradeSeries } from "@/lib/berkeleytime/analytics-utils";
import { GRADE_LETTERS } from "@/lib/berkeleytime/format-utils";
import { EmptyGridHashIcon } from "./icons";

interface GradesDistributionChartProps {
  series: ComputedGradeSeries[];
  selectedId: string | null;
  hoveredGrade: string | null;
  onHoverGrade: (letter: string | null) => void;
}

function roundedTopBarPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): string {
  if (h <= 0.4) return "";
  const rad = Math.min(r, w / 2, h);
  return [
    `M ${x.toFixed(2)} ${(y + h).toFixed(2)}`,
    `L ${x.toFixed(2)} ${(y + rad).toFixed(2)}`,
    `Q ${x.toFixed(2)} ${y.toFixed(2)} ${(x + rad).toFixed(2)} ${y.toFixed(2)}`,
    `L ${(x + w - rad).toFixed(2)} ${y.toFixed(2)}`,
    `Q ${(x + w).toFixed(2)} ${y.toFixed(2)} ${(x + w).toFixed(2)} ${(y + rad).toFixed(2)}`,
    `L ${(x + w).toFixed(2)} ${(y + h).toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function GradesDistributionChart({
  series,
  selectedId,
  hoveredGrade,
  onHoverGrade,
}: GradesDistributionChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pointerY, setPointerY] = useState<number>(210);

  const visibleSeries = useMemo(
    () => series.filter((s) => !s.hidden),
    [series]
  );

  const hasCourses = series.length > 0;
  const hasVisibleData = visibleSeries.length > 0;

  const { yMax, yTicks } = useMemo(() => {
    if (!hasVisibleData) {
      return { yMax: 60, yTicks: [0, 15, 30, 45, 60] };
    }
    let peak = 15;
    for (const s of visibleSeries) {
      for (const b of s.buckets) {
        if (b.pct > peak) peak = b.pct;
      }
    }
    const step = peak > 60 ? 20 : peak > 45 ? 15 : peak > 30 ? 15 : peak > 20 ? 10 : 5;
    const niceMax = Math.max(step * 4, Math.ceil(peak / step) * step);
    const tickCount = 4;
    const interval = niceMax / tickCount;
    return {
      yMax: niceMax,
      yTicks: [0, interval, interval * 2, interval * 3, niceMax],
    };
  }, [visibleSeries, hasVisibleData]);

  // SVG coordinate system matching 1009x550 desktop proportions
  const svgW = 1000;
  const svgH = 550;
  const padLeft = 64;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 36;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;
  const slotW = plotW / GRADE_LETTERS.length;

  const hoveredIdx = hoveredGrade
    ? GRADE_LETTERS.indexOf(hoveredGrade as (typeof GRADE_LETTERS)[number])
    : -1;

  // Tooltip items: if a course card is selected, show ONLY that selected course (if visible);
  // otherwise show all visible courses sorted descending by percentage (matching live Berkeleytime).
  const tooltipRows = useMemo(() => {
    if (!hoveredGrade || !hasVisibleData) return [];
    const targetSeries =
      selectedId && visibleSeries.some((s) => s.id === selectedId)
        ? visibleSeries.filter((s) => s.id === selectedId)
        : visibleSeries;

    return targetSeries
      .map((s) => {
        const bucket = s.buckets.find((b) => b.letter === hoveredGrade);
        return {
          id: s.id,
          code: s.course.code,
          color: s.color,
          pct: bucket?.pct ?? 0,
        };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [hoveredGrade, hasVisibleData, selectedId, visibleSeries]);

  // Compute smooth gliding tooltip transform coordinates
  const tooltipPos = useMemo(() => {
    if (hoveredIdx < 0) return { xPct: 0, yPx: 180, flipLeft: false };
    const colRightRatio = (padLeft + slotW * (hoveredIdx + 1)) / svgW;
    const colLeftRatio = (padLeft + slotW * hoveredIdx) / svgW;
    const flipLeft = hoveredIdx >= 10;
    const xPct = flipLeft ? colLeftRatio * 100 : colRightRatio * 100;
    return {
      xPct,
      yPx: Math.max(24, Math.min(340, pointerY - 28)),
      flipLeft,
    };
  }, [hoveredIdx, padLeft, slotW, svgW, pointerY]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointerY(e.clientY - rect.top);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => onHoverGrade(null)}
      className="relative flex-1 min-w-0 max-w-[1500px] h-[550px] max-[1000px]:h-[400px] max-[640px]:h-[250px] select-none"
    >
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label="Grade distribution chart"
      >
        {/* Horizontal dashed gridlines + Y-axis labels */}
        {hasVisibleData ? (
          yTicks.map((tick) => {
            const y = padTop + plotH - (tick / yMax) * plotH;
            return (
              <g key={tick}>
                {tick > 0 && (
                  <line
                    x1={padLeft}
                    x2={svgW - padRight}
                    y1={y}
                    y2={y}
                    stroke="var(--border-color)"
                    strokeDasharray="3 3"
                  />
                )}
                <line
                  x1={padLeft - 6}
                  x2={padLeft}
                  y1={y}
                  y2={y}
                  stroke="var(--bt-chart-axis)"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--paragraph-color)"
                  fontSize={12}
                >
                  {tick.toFixed(1)}%
                </text>
              </g>
            );
          })
        ) : (
          /* Empty state top dashed hairline matching live empty chart */
          <line
            x1={padLeft}
            x2={svgW - padRight}
            y1={padTop}
            y2={padTop}
            stroke="var(--border-color)"
            strokeDasharray="3 3"
          />
        )}

        {/* Y and X Axes */}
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

        {/* Hover Column Highlight Cursor */}
        {hasVisibleData && hoveredIdx >= 0 && (
          <rect
            x={padLeft + slotW * hoveredIdx}
            y={padTop}
            width={slotW}
            height={plotH}
            fill="var(--border-color)"
            fillOpacity={0.5}
            className="pointer-events-none transition-[x] duration-75 ease-out"
          />
        )}

        {/* Grouped Bars & X-Axis Labels */}
        {GRADE_LETTERS.map((letter, colIdx) => {
          const colLeft = padLeft + slotW * colIdx;
          const colCenter = colLeft + slotW / 2;
          const n = visibleSeries.length;
          const groupPad = n === 1 ? slotW * 0.28 : n === 2 ? slotW * 0.2 : slotW * 0.12;
          const innerGap = n > 1 ? 4 : 0;
          const availW = Math.max(8, slotW - groupPad * 2);
          const barW = n > 0 ? Math.max(4, (availW - innerGap * (n - 1)) / n) : 0;
          const startX = colCenter - (barW * n + innerGap * Math.max(0, n - 1)) / 2;

          return (
            <g key={letter}>
              {/* X-axis tick */}
              <line
                x1={colCenter}
                x2={colCenter}
                y1={padTop + plotH}
                y2={padTop + plotH + 6}
                stroke="var(--bt-chart-axis)"
              />
              <text
                x={colCenter}
                y={padTop + plotH + 22}
                textAnchor="middle"
                fill="var(--paragraph-color)"
                fontSize={12}
              >
                {letter}
              </text>

              {/* Series Bars in this Grade Column */}
              {hasVisibleData &&
                visibleSeries.map((s, sIdx) => {
                  const bucket = s.buckets.find((b) => b.letter === letter);
                  const pct = bucket?.pct ?? 0;
                  const bh = Math.max(0, (pct / yMax) * plotH);
                  const bx = startX + sIdx * (barW + innerGap);
                  const by = padTop + plotH - bh;
                  const isDimmed = selectedId !== null && selectedId !== s.id;
                  const d = roundedTopBarPath(bx, by, barW, bh, Math.min(3, bh));
                  if (!d) return null;

                  return (
                    <path
                      key={`${s.id}-${letter}`}
                      d={d}
                      fill={s.color}
                      fillOpacity={isDimmed ? 0.25 : 1}
                      className="bt-anim-bar-grow pointer-events-none transition-[fill-opacity] duration-150 ease-out"
                      style={{ animationDelay: `${colIdx * 10}ms` }}
                    />
                  );
                })}

              {/* Interactive Column Hit Zone */}
              {hasVisibleData && (
                <rect
                  x={colLeft}
                  y={padTop}
                  width={slotW}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => onHoverGrade(letter)}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Centered Empty State Overlay */}
      {!hasCourses && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 pb-6 pl-12 text-center">
          <EmptyGridHashIcon size={42} className="text-[var(--label-color)]" />
          <p className="m-0 text-[14px] leading-[1.45] text-[var(--label-color)]">
            You have not added
            <br />
            any classes yet
          </p>
        </div>
      )}

      {/* Smooth-Gliding Tooltip Card matching live _tooltipCard_1w71w_1 */}
      {hasVisibleData && hoveredGrade && tooltipRows.length > 0 && (
        <div
          className="bt-anim-tooltip pointer-events-none absolute top-0 left-0 z-20 min-w-[180px] max-w-[350px] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
          style={{
            left: `${tooltipPos.xPct}%`,
            transform: `translate(${tooltipPos.flipLeft ? "calc(-100% - 12px)" : "12px"}, ${tooltipPos.yPx}px)`,
            transition: "left 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
            boxShadow: "0 0 12px #0000000f",
          }}
        >
          <div className="border-b border-[var(--border-color)] px-3 py-2 text-[14px] font-medium leading-[1.2] text-[var(--heading-color)]">
            Grade: {hoveredGrade}
          </div>
          <div className="flex flex-col gap-[10px] p-3 leading-[1.3]">
            {tooltipRows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-4 text-[14px]"
              >
                <span className="flex items-center gap-2 text-[var(--heading-color)]">
                  <span
                    className="h-2 w-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: row.color }}
                  />
                  <span className="font-normal">{row.code}</span>
                </span>
                <span className="font-medium tabular-nums text-[var(--heading-color)]">
                  {row.pct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
