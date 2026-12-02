"use client";

import { useMemo } from "react";
import {
  buildCalendarBlocks,
  getScheduleColorHex,
  type CalendarRenderBlock,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import { formatLocationName } from "@/lib/berkeleytime/utils";

interface WeeklyScheduleGridProps {
  schedule: UserSchedule | null;
  onSelectCourseId?: (courseId: string) => void;
}

const START_HOUR = 8;
const END_HOUR = 22; // 8 AM through 9 PM visible (14 rows)
const HOUR_HEIGHT = 60;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

// Live Berkeleytime columns: Sunday -> Saturday
const COLUMNS: ReadonlyArray<{ label: string; dayIndex: number }> = [
  { label: "Sunday", dayIndex: 6 },
  { label: "Monday", dayIndex: 0 },
  { label: "Tuesday", dayIndex: 1 },
  { label: "Wednesday", dayIndex: 2 },
  { label: "Thursday", dayIndex: 3 },
  { label: "Friday", dayIndex: 4 },
  { label: "Saturday", dayIndex: 5 },
];

function formatHourLabel(hour24: number): string {
  const period = hour24 >= 12 ? "PM" : "AM";
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h12} ${period}`;
}

function layoutDayBlocks(dayBlocks: CalendarRenderBlock[]) {
  const sorted = [...dayBlocks].sort(
    (a, b) => a.startMin - b.startMin || b.endMin - a.endMin
  );
  const cols: CalendarRenderBlock[][] = [];
  const meta = new Map<string, { col: number; totalCols: number }>();

  for (const blk of sorted) {
    let placed = false;
    for (let c = 0; c < cols.length; c++) {
      const last = cols[c][cols[c].length - 1];
      if (last.endMin <= blk.startMin) {
        cols[c].push(blk);
        meta.set(blk.id, { col: c, totalCols: 1 });
        placed = true;
        break;
      }
    }
    if (!placed) {
      cols.push([blk]);
      meta.set(blk.id, { col: cols.length - 1, totalCols: 1 });
    }
  }

  for (const blk of sorted) {
    const overlapping = sorted.filter(
      (other) => other.startMin < blk.endMin && other.endMin > blk.startMin
    );
    const maxCol = Math.max(
      ...overlapping.map((o) => (meta.get(o.id)?.col ?? 0) + 1),
      1
    );
    const cur = meta.get(blk.id);
    if (cur) cur.totalCols = maxCol;
  }

  return sorted.map((blk) => ({
    blk,
    col: meta.get(blk.id)?.col ?? 0,
    totalCols: meta.get(blk.id)?.totalCols ?? 1,
  }));
}

export function WeeklyScheduleGrid({
  schedule,
  onSelectCourseId,
}: WeeklyScheduleGridProps) {
  const blocks = useMemo(
    () => (schedule ? buildCalendarBlocks(schedule) : []),
    [schedule]
  );

  return (
    <div className="bt-thin-scrollbar h-full w-full overflow-auto bg-[var(--background-color)]">
      <div className="flex min-w-[1080px] flex-col">
        {/* Sticky 32px Day Header Row (matching _header_p3avu_7) */}
        <div className="sticky top-0 z-[5] flex h-8 border-b border-[var(--border-color)] bg-[var(--background-color)] text-[12px] leading-none text-[var(--label-color)]">
          <div className="sticky left-0 z-[6] flex w-16 shrink-0 items-center justify-end border-r border-[var(--border-color)] bg-[var(--background-color)] px-3">
            PST
          </div>
          <div className="grid flex-1 grid-cols-7">
            {COLUMNS.map((col) => (
              <div
                key={col.label}
                className="flex items-center justify-center border-r border-[var(--border-color)] last:border-r-0"
              >
                {col.label}
              </div>
            ))}
          </div>
        </div>

        {/* Scrollable Hour Grid Body */}
        <div className="flex">
          {/* Sticky Left 64px Hour Gutter (matching _sideBar_p3avu_76) */}
          <div className="sticky left-0 z-[4] flex w-16 shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--background-color)]">
            {HOURS.map((h) => (
              <div
                key={h}
                className="flex items-start justify-end px-3 text-[12px] text-[var(--label-color)] tabular-nums"
                style={{ height: HOUR_HEIGHT }}
              >
                <span className="-translate-y-1.5">{formatHourLabel(h)}</span>
              </div>
            ))}
          </div>

          {/* 7 Day Columns */}
          <div className="grid flex-1 grid-cols-7">
            {COLUMNS.map((col) => {
              const positioned = layoutDayBlocks(
                blocks.filter((b) => b.dayIndex === col.dayIndex)
              );

              return (
                <div
                  key={col.label}
                  className="relative border-r border-[var(--border-color)] last:border-r-0"
                >
                  {HOURS.map((h, i) => (
                    <div
                      key={h}
                      className={i > 0 ? "border-t border-[var(--border-color)]" : ""}
                      style={{ height: HOUR_HEIGHT }}
                    />
                  ))}

                  {positioned.map(({ blk, col: cIdx, totalCols }) => {
                    const startMin = Math.max(START_HOUR * 60, blk.startMin);
                    const endMin = Math.min(END_HOUR * 60, blk.endMin);
                    const top = ((startMin - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                    const height = Math.max(
                      24,
                      ((endMin - startMin) / 60) * HOUR_HEIGHT - 2
                    );
                    const widthPct = 100 / totalCols;
                    const leftPct = cIdx * widthPct;
                    const clickable = Boolean(blk.courseId && onSelectCourseId);

                    return (
                      <div
                        key={blk.id}
                        role={clickable ? "button" : undefined}
                        tabIndex={clickable ? 0 : undefined}
                        onClick={() => {
                          if (blk.courseId && onSelectCourseId) {
                            onSelectCourseId(blk.courseId);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (
                            clickable &&
                            (e.key === "Enter" || e.key === " ") &&
                            blk.courseId &&
                            onSelectCourseId
                          ) {
                            e.preventDefault();
                            onSelectCourseId(blk.courseId);
                          }
                        }}
                        title={`${blk.title} — ${formatLocationName(blk.subtitle)}`}
                        className={`absolute z-[2] overflow-hidden rounded-[4px] p-2 text-[12px] text-white transition-opacity ${
                          clickable ? "cursor-pointer hover:brightness-105" : ""
                        }`}
                        style={{
                          top: top + 1,
                          height,
                          left: `calc(${leftPct}% + 2px)`,
                          width: `calc(${widthPct}% - 4px)`,
                          backgroundColor: getScheduleColorHex(blk.color),
                          opacity: blk.hidden ? 0.4 : 1,
                        }}
                      >
                        <div className="truncate font-medium leading-tight">
                          {blk.title}
                        </div>
                        <div className="mt-0.5 truncate text-[10px] leading-tight text-white/75">
                          {formatLocationName(blk.subtitle)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
