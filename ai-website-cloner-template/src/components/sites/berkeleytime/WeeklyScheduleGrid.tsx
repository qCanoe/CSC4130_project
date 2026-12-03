"use client";

import { memo, useMemo } from "react";
import type { CatalogCourse } from "@/lib/berkeleytime/types";
import {
  buildCalendarBlocks,
  getScheduleColorHex,
  parseTimeToMinutes,
  type CalendarRenderBlock,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import {
  detectScheduleConflicts,
  formatMinutes24,
} from "@/lib/berkeleytime/plan-logic";
import {
  formatLocationName,
  formatSectionBadge,
} from "@/lib/berkeleytime/format-utils";
import { getCatalogCourseById } from "@/lib/berkeleytime/catalog-store";
import { EyeIcon, LockIcon } from "./icons";

interface WeeklyScheduleGridProps {
  schedule: UserSchedule | null;
  previewCourse?: CatalogCourse | null;
  onSelectCourseId?: (courseId: string) => void;
}

const START_HOUR = 8;
const END_HOUR = 22; // 8 AM through 9 PM visible (14 rows)
const HOUR_HEIGHT = 60;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

// Preserve original 7-column layout: Sunday -> Saturday
const COLUMNS: ReadonlyArray<{ label: string; dayIndex: number }> = [
  { label: "Sunday", dayIndex: 6 },
  { label: "Monday", dayIndex: 0 },
  { label: "Tuesday", dayIndex: 1 },
  { label: "Wednesday", dayIndex: 2 },
  { label: "Thursday", dayIndex: 3 },
  { label: "Friday", dayIndex: 4 },
  { label: "Saturday", dayIndex: 5 },
];

const DAY_NAMES_BY_IDX = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

function formatHourLabel(hour24: number): string {
  const period = hour24 >= 12 ? "PM" : "AM";
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h12} ${period}`;
}

interface PositionedBlock {
  blk: CalendarRenderBlock;
  col: number;
  totalCols: number;
  overlapsWith: string[];
}

function layoutDayBlocks(dayBlocks: CalendarRenderBlock[]): PositionedBlock[] {
  const sorted = [...dayBlocks].sort(
    (a, b) => a.startMin - b.startMin || b.endMin - a.endMin
  );
  const cols: CalendarRenderBlock[][] = [];
  const meta = new Map<string, { col: number; totalCols: number; overlapsWith: string[] }>();

  for (const blk of sorted) {
    let placed = false;
    for (let c = 0; c < cols.length; c++) {
      const last = cols[c][cols[c].length - 1];
      if (last.endMin <= blk.startMin) {
        cols[c].push(blk);
        meta.set(blk.id, { col: c, totalCols: 1, overlapsWith: [] });
        placed = true;
        break;
      }
    }
    if (!placed) {
      cols.push([blk]);
      meta.set(blk.id, { col: cols.length - 1, totalCols: 1, overlapsWith: [] });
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
    if (cur) {
      cur.totalCols = maxCol;
      if (!blk.hidden && !blk.isReplaced) {
        cur.overlapsWith = overlapping
          .filter((o) => o.id !== blk.id && !o.hidden && !o.isReplaced)
          .map((o) => (o.locked ? `${o.title} (Locked)` : o.title));
      }
    }
  }

  return sorted.map((blk) => ({
    blk,
    col: meta.get(blk.id)?.col ?? 0,
    totalCols: meta.get(blk.id)?.totalCols ?? 1,
    overlapsWith: meta.get(blk.id)?.overlapsWith ?? [],
  }));
}

export const WeeklyScheduleGrid = memo(function WeeklyScheduleGrid({
  schedule,
  previewCourse = null,
  onSelectCourseId,
}: WeeklyScheduleGridProps) {
  const { allBlocks, previewConflicts, hasLocked, hasPreview, hasReplaced, hasOverlap } =
    useMemo(() => {
      const baseBlocks = schedule ? buildCalendarBlocks(schedule) : [];

      // Mark existing sibling blocks as Replaced when previewing a different section of the same course
      const annotated: CalendarRenderBlock[] = baseBlocks.map((b) => {
        if (!previewCourse || !b.courseId) return b;
        const c = getCatalogCourseById(b.courseId);
        if (
          c &&
          c.id !== previewCourse.id &&
          c.subject === previewCourse.subject &&
          c.courseNumber === previewCourse.courseNumber
        ) {
          return { ...b, isReplaced: true };
        }
        return b;
      });

      const previewBlocks: CalendarRenderBlock[] = [];
      const alreadyInSchedule = Boolean(
        previewCourse && schedule?.classes.some((c) => c.courseId === previewCourse.id && !c.hidden)
      );

      if (previewCourse && !alreadyInSchedule) {
        previewCourse.meetings.forEach((m, mIdx) => {
          const sMin = parseTimeToMinutes(m.startTime);
          const eMin = parseTimeToMinutes(m.endTime);
          if (sMin === null || eMin === null || eMin <= sMin) return;
          m.days.forEach((active, dIdx) => {
            if (!active) return;
            previewBlocks.push({
              id: `preview-${previewCourse.id}-${mIdx}-${dIdx}`,
              title: `${previewCourse.subject} ${previewCourse.courseNumber} ${formatSectionBadge(previewCourse.number)}`,
              subtitle: m.location ? m.location : "Preview",
              dayIndex: dIdx,
              startMin: sMin,
              endMin: eMin,
              color: "blue",
              hidden: false,
              isPreview: true,
              kind: "class",
              courseId: previewCourse.id,
            });
          });
        });
      }

      const combined = [...annotated, ...previewBlocks];
      const pConflicts =
        previewCourse && schedule
          ? detectScheduleConflicts(schedule, previewCourse, null, true)
          : [];

      // Check whether any active blocks overlap
      let anyOverlap = pConflicts.length > 0;
      if (!anyOverlap) {
        for (let i = 0; i < combined.length; i++) {
          const a = combined[i];
          if (a.hidden || a.isReplaced) continue;
          for (let j = i + 1; j < combined.length; j++) {
            const b = combined[j];
            if (b.hidden || b.isReplaced) continue;
            if (a.dayIndex === b.dayIndex && a.startMin < b.endMin && b.startMin < a.endMin) {
              anyOverlap = true;
              break;
            }
          }
          if (anyOverlap) break;
        }
      }

      return {
        allBlocks: combined,
        previewConflicts: pConflicts,
        hasLocked: combined.some((b) => b.locked && !b.hidden),
        hasPreview: previewBlocks.length > 0,
        hasReplaced: combined.some((b) => b.isReplaced),
        hasOverlap: anyOverlap,
      };
    }, [schedule, previewCourse]);

  const showDynamicLegend = hasLocked || hasPreview || hasOverlap || hasReplaced;

  // Compute positioned blocks per day once so visual grid & screen-reader table stay 100% in sync (C30 / §2.2 #5)
  const columnsWithBlocks = useMemo(
    () =>
      COLUMNS.map((col) => ({
        ...col,
        positioned: layoutDayBlocks(
          allBlocks.filter((b) => b.dayIndex === col.dayIndex)
        ),
      })),
    [allBlocks]
  );

  const srRows = useMemo(() => {
    return columnsWithBlocks
      .flatMap((col) =>
        col.positioned
          .filter(({ blk }) => !blk.hidden)
          .map(({ blk, overlapsWith }) => {
            const stateParts: string[] = [];
            if (blk.isPreview) stateParts.push("Preview");
            else if (blk.isReplaced) stateParts.push("Replaced");
            else if (blk.locked) stateParts.push("Locked");
            else stateParts.push("In my plan");

            if (overlapsWith.length > 0) {
              stateParts.push(`overlaps ${overlapsWith.join(", ")}`);
            }
            return {
              id: blk.id,
              day: DAY_NAMES_BY_IDX[blk.dayIndex] ?? col.label,
              time: `${formatMinutes24(blk.startMin)}–${formatMinutes24(blk.endMin)}`,
              course: blk.title,
              state: stateParts.join(" · "),
            };
          })
      );
  }, [columnsWithBlocks]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--background-color)]">
      {/* Slim Dynamic Legend Bar (C18) — only shows block states currently on screen */}
      {showDynamicLegend && (
        <div
          aria-label="Timetable legend"
          className="flex h-8 shrink-0 items-center gap-4 border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 text-[12px] font-medium text-[var(--paragraph-color)] overflow-x-auto bt-no-scrollbar"
        >
          <span className="inline-flex items-center gap-1.5 shrink-0">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--blue-500)]" />
            <span>In my plan</span>
          </span>
          {hasLocked && (
            <span className="inline-flex items-center gap-1 shrink-0 text-[var(--heading-color)]">
              <LockIcon size={11} />
              <span>Locked</span>
            </span>
          )}
          {hasPreview && (
            <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--blue-500)]">
              <span className="h-2.5 w-2.5 rounded-[2px] border border-dashed border-[var(--blue-500)] bg-[var(--blue-500-20)]" />
              <span>Preview (not saved)</span>
            </span>
          )}
          {hasReplaced && (
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <span className="pp-block-replaced h-2.5 w-2.5 rounded-[2px] bg-[var(--zinc-500)]" />
              <span>Replaced</span>
            </span>
          )}
          {hasOverlap && (
            <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--red-500)]">
              <span className="h-2.5 w-2.5 rounded-[2px] border-2 border-[var(--red-500)]" />
              <span>
                {previewConflicts.length > 0
                  ? previewConflicts[0].summary
                  : "Time overlap"}
              </span>
            </span>
          )}
        </div>
      )}

      {/* Visually-Hidden Semantic Table for Screen Readers (C30 & Verification §2.2 #5) */}
      <table className="sr-only">
        <caption>Your weekly timetable</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Time</th>
            <th scope="col">Course</th>
            <th scope="col">State</th>
          </tr>
        </thead>
        <tbody>
          {srRows.map((row) => (
            <tr key={row.id}>
              <td>{row.day}</td>
              <td>{row.time}</td>
              <td>{row.course}</td>
              <td>{row.state}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Preserved 7-Column Weekly Schedule Grid */}
      <div
        aria-hidden="true"
        className="bt-thin-scrollbar flex-1 min-h-0 w-full overflow-auto bg-[var(--background-color)]"
      >
        <div className="flex min-w-[1080px] flex-col">
          {/* Sticky 32px Day Header Row */}
          <div className="sticky top-0 z-[5] flex h-8 border-b border-[var(--border-color)] bg-[var(--background-color)] text-[12px] leading-none text-[var(--label-color)]">
            <div className="sticky left-0 z-[6] flex w-16 shrink-0 items-center justify-end border-r border-[var(--border-color)] bg-[var(--background-color)] px-3">
              CST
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
            {/* Sticky Left 64px Hour Gutter (8 AM kept cleanly below header border without top clipping) */}
            <div className="sticky left-0 z-[4] flex w-16 shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--background-color)]">
              {HOURS.map((h, idx) => (
                <div
                  key={h}
                  className="flex items-start justify-end px-3 text-[12px] text-[var(--label-color)] tabular-nums"
                  style={{ height: HOUR_HEIGHT }}
                >
                  <span className={idx === 0 ? "pt-1 leading-none" : "-translate-y-1.5 leading-none"}>
                    {formatHourLabel(h)}
                  </span>
                </div>
              ))}
            </div>

            {/* 7 Day Columns */}
            <div className="grid flex-1 grid-cols-7">
              {columnsWithBlocks.map((col) => (
                <div
                  key={col.label}
                  className="pp-grid-col relative border-r border-[var(--border-color)] last:border-r-0"
                >
                  {HOURS.map((h, i) => (
                    <div
                      key={h}
                      className={i > 0 ? "border-t border-[var(--border-color)]" : ""}
                      style={{ height: HOUR_HEIGHT }}
                    />
                  ))}

                  {col.positioned.map(({ blk, col: cIdx, totalCols, overlapsWith }) => {
                    const startMin = Math.max(START_HOUR * 60, blk.startMin);
                    const endMin = Math.min(END_HOUR * 60, blk.endMin);
                    const top = ((startMin - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                    const height = Math.max(
                      24,
                      ((endMin - startMin) / 60) * HOUR_HEIGHT - 2
                    );
                    const widthPct = 100 / totalCols;
                    const leftPct = cIdx * widthPct;
                    const clickable = Boolean(blk.courseId && onSelectCourseId && !blk.isPreview);
                    const isOverlapping = overlapsWith.length > 0;
                    const timeLabel = `${formatMinutes24(blk.startMin)}–${formatMinutes24(blk.endMin)}`;

                    return (
                      <div
                        key={blk.id}
                        onClick={() => {
                          if (clickable && blk.courseId && onSelectCourseId) {
                            onSelectCourseId(blk.courseId);
                          }
                        }}
                        title={`${blk.title} (${timeLabel}) — ${formatLocationName(blk.subtitle)}${
                          isOverlapping ? ` · Overlaps ${overlapsWith.join(", ")}` : ""
                        }`}
                        className={`absolute overflow-hidden rounded-[4px] p-1.5 text-[12px] transition-opacity ${
                          blk.isPreview
                            ? "pp-block-preview z-[4]"
                            : "z-[2] text-white"
                        } ${blk.isReplaced ? "pp-block-replaced" : ""} ${
                          isOverlapping ? "pp-block-overlap z-[5]" : ""
                        } ${clickable ? "cursor-pointer hover:brightness-105" : ""}`}
                        style={{
                          top: top + 1,
                          height,
                          left: `calc(${leftPct}% + 2px)`,
                          width: `calc(${widthPct}% - 4px)`,
                          backgroundColor: blk.isPreview
                            ? undefined
                            : getScheduleColorHex(blk.color),
                          opacity: blk.hidden ? 0.35 : blk.isReplaced ? 0.55 : 1,
                        }}
                      >
                        <div className="flex items-center justify-between gap-1 leading-tight">
                          <span className="bt-course-heading truncate font-semibold">{blk.title}</span>
                          {blk.locked && !blk.isPreview && (
                            <LockIcon
                              size={12}
                              className="shrink-0 opacity-90"
                            />
                          )}
                          {blk.isPreview && (
                            <EyeIcon
                              size={12}
                              className="shrink-0 text-[var(--blue-500)]"
                            />
                          )}
                        </div>
                        <div
                          className={`mt-0.5 truncate text-[12px] leading-tight tabular-nums ${
                            blk.isPreview
                              ? "text-[var(--secondary-color)]"
                              : "text-white/90"
                          }`}
                        >
                          {timeLabel}
                        </div>
                        {height >= 64 && (
                          <div
                            className={`mt-0.5 truncate text-[12px] leading-tight ${
                              blk.isPreview
                                ? "text-[var(--paragraph-color)]"
                                : "text-white/80"
                            }`}
                          >
                            {formatLocationName(blk.subtitle)}
                          </div>
                        )}
                        {(blk.isPreview || blk.isReplaced || isOverlapping) && height >= 76 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {isOverlapping && (
                              <span className="inline-flex rounded bg-[var(--red-500)] px-1.5 py-0.5 text-[12px] font-semibold leading-none text-white">
                                Overlap
                              </span>
                            )}
                            {blk.isPreview && (
                              <span className="inline-flex rounded bg-[var(--blue-500)] px-1.5 py-0.5 text-[12px] font-semibold leading-none text-white">
                                Preview
                              </span>
                            )}
                            {blk.isReplaced && (
                              <span className="inline-flex rounded bg-black/45 px-1.5 py-0.5 text-[12px] font-semibold leading-none text-white">
                                Replaced
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
