"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { GradeDistributionData } from "@/lib/berkeleytime/types";
import { GRADE_LETTERS } from "@/lib/berkeleytime/format-utils";
import { ArrowUpRightIcon } from "./icons";

interface GradeChartProps {
  gradeDistribution: GradeDistributionData | null;
  subject: string;
  courseNumber: string;
}

export function GradeChart({
  gradeDistribution,
  subject,
  courseNumber,
}: GradeChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { bars, totalGrades, yMax, yTicks } = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const item of gradeDistribution?.distribution ?? []) {
      countMap.set(item.letter, (countMap.get(item.letter) ?? 0) + item.count);
    }

    const total = Array.from(countMap.values()).reduce((sum, v) => sum + v, 0);
    const items = GRADE_LETTERS.map((letter) => {
      const count = countMap.get(letter) ?? 0;
      const pct = total > 0 ? (count / total) * 100 : 0;
      return { letter, count, pct };
    });

    const maxPct = Math.max(...items.map((b) => b.pct), 15);
    const niceMax = Math.ceil(maxPct / 15) * 15;
    const step = niceMax / 4;
    const ticks = [0, step, step * 2, step * 3, niceMax];

    return { bars: items, totalGrades: total, yMax: niceMax, yTicks: ticks };
  }, [gradeDistribution]);

  const localGradesUrl = `/grades?input=${encodeURIComponent(`${subject} ${courseNumber}`)}`;

  const svgW = 560;
  const svgH = 290;
  const padLeft = 48;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 32;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;
  const slotW = plotW / bars.length;
  const barW = Math.max(12, slotW * 0.72);

  const hovered = hoveredIdx !== null ? bars[hoveredIdx] : null;
  const tooltipLeftPct =
    hoveredIdx !== null
      ? Math.min(72, Math.max(18, ((padLeft + slotW * (hoveredIdx + 1.1)) / svgW) * 100))
      : 50;

  return (
    <div className="rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="flex flex-col gap-1">
          <h3 className="m-0 text-[18px] font-medium leading-6 text-[var(--heading-color)]">
            Historical Grade Distribution
          </h3>
          <p className="m-0 text-[13px] text-[var(--label-color)]">
            {totalGrades > 0
              ? `From ${totalGrades.toLocaleString()} course grades`
              : "No historical grade data available"}
          </p>
        </div>

        <Link
          href={localGradesUrl}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
        >
          <span>Open in Grades</span>
          <ArrowUpRightIcon size={13} />
        </Link>
      </div>

      {/* Chart Area */}
      {totalGrades === 0 ? (
        <div className="flex h-[290px] flex-col items-center justify-center text-center">
          <p className="m-0 text-[15px] font-medium text-[var(--heading-color)]">
            No grade data yet
          </p>
          <p className="mt-1.5 max-w-[360px] text-[13px] text-[var(--paragraph-color)]">
            Grade distributions are published after historical terms complete.
          </p>
        </div>
      ) : (
        <div className="relative w-full select-none">
          <svg
            key={`${subject}-${courseNumber}`}
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={`Historical grade distribution for ${subject} ${courseNumber}`}
          >
            {/* Horizontal dashed gridlines + Y-axis labels */}
            {yTicks.map((tick) => {
              const y = padTop + plotH - (tick / yMax) * plotH;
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
                    {tick.toFixed(1)}%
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

            {/* Bars */}
            {bars.map((bar, i) => {
              const cx = padLeft + slotW * i + slotW / 2;
              const bx = cx - barW / 2;
              const bh = Math.max(0, (bar.pct / yMax) * plotH);
              const by = padTop + plotH - bh;
              const isHovered = hoveredIdx === i;

              return (
                <g
                  key={bar.letter}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  {/* Full column hover highlight (matching live step_205_shot_1) */}
                  <rect
                    x={padLeft + slotW * i}
                    y={padTop}
                    width={slotW}
                    height={plotH}
                    fill="var(--button-hover-color)"
                    opacity={isHovered ? 0.9 : 0}
                    className="transition-opacity duration-100"
                  />
                  {bh > 0 && (
                    <path
                      d={roundedTopBarPath(bx, by, barW, bh, Math.min(4, bh))}
                      fill={isHovered ? "var(--blue-600)" : "var(--blue-500)"}
                      className="bt-anim-bar-grow"
                      style={{ animationDelay: `${i * 12}ms` }}
                    />
                  )}
                  <text
                    x={cx}
                    y={padTop + plotH + 18}
                    textAnchor="middle"
                    fill={
                      isHovered ? "var(--heading-color)" : "var(--paragraph-color)"
                    }
                    fontWeight={isHovered ? 600 : 400}
                    fontSize={11}
                  >
                    {bar.letter}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Interactive Tooltip Card matching live step_205_shot_1_live-hover-grade-bar.png */}
          {hovered && hoveredIdx !== null && (
            <div
              className="bt-anim-fade pointer-events-none absolute top-[42%] z-10 min-w-[180px] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] transition-[left] duration-100 ease-out"
              style={{
                left: `${tooltipLeftPct}%`,
                boxShadow: "var(--tooltip-shadow)",
              }}
            >
              <div className="border-b border-[var(--border-color)] px-3 py-2 text-[13px] font-medium text-[var(--heading-color)]">
                Grade: {hovered.letter}
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5 text-[13px]">
                <span className="flex items-center gap-2 text-[var(--secondary-color)]">
                  <span className="h-2 w-2 rounded-[2px] bg-[var(--blue-500)]" />
                  All semesters
                </span>
                <span className="font-semibold tabular-nums text-[var(--heading-color)]">
                  {hovered.pct.toFixed(1)}%
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function roundedTopBarPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): string {
  const rad = Math.min(r, w / 2, h);
  return [
    `M ${x} ${y + h}`,
    `L ${x} ${y + rad}`,
    `Q ${x} ${y} ${x + rad} ${y}`,
    `L ${x + w - rad} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + rad}`,
    `L ${x + w} ${y + h}`,
    "Z",
  ].join(" ");
}
