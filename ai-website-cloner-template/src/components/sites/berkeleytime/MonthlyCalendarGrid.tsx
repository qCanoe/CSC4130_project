"use client";

import { useMemo } from "react";
import {
  buildCalendarBlocks,
  getScheduleColorHex,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";

interface MonthlyCalendarGridProps {
  schedule: UserSchedule;
}

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

interface MonthSpec {
  year: number;
  monthIndex: number; // 0-based
  name: string;
  examWeekDay?: number;
}

function getSemesterMonths(semester: string): MonthSpec[] {
  if (semester.startsWith("Fall")) {
    return [
      { year: 2026, monthIndex: 8, name: "September" },
      { year: 2026, monthIndex: 9, name: "October" },
      { year: 2026, monthIndex: 10, name: "November" },
      { year: 2026, monthIndex: 11, name: "December", examWeekDay: 14 },
    ];
  }
  return [
    { year: 2027, monthIndex: 0, name: "January" },
    { year: 2027, monthIndex: 1, name: "February" },
    { year: 2027, monthIndex: 2, name: "March" },
    { year: 2027, monthIndex: 3, name: "April" },
    { year: 2027, monthIndex: 4, name: "May", examWeekDay: 10 },
  ];
}

function buildMonthCells(year: number, monthIndex: number) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;

  const cells: Array<{
    date: Date;
    inMonth: boolean;
    dayOfMonth: number;
    weekdayMonZero: number; // 0=Mon..6=Sun
  }> = [];

  for (let i = 0; i < totalCells; i++) {
    const d = new Date(year, monthIndex, 1 - startDow + i);
    const dow = d.getDay();
    const weekdayMonZero = dow === 0 ? 6 : dow - 1;
    cells.push({
      date: d,
      inMonth: d.getMonth() === monthIndex,
      dayOfMonth: d.getDate(),
      weekdayMonZero,
    });
  }
  return cells;
}

export function MonthlyCalendarGrid({ schedule }: MonthlyCalendarGridProps) {
  const blocks = useMemo(
    () => buildCalendarBlocks(schedule).filter((b) => !b.hidden),
    [schedule]
  );
  const months = useMemo(
    () => getSemesterMonths(schedule.semester),
    [schedule.semester]
  );

  const uniqueClasses = useMemo(() => {
    const seen = new Map<string, { title: string; color: string }>();
    for (const blk of blocks) {
      if (blk.kind === "class" && !seen.has(blk.title)) {
        seen.set(blk.title, {
          title: blk.title,
          color: getScheduleColorHex(blk.color),
        });
      }
    }
    return Array.from(seen.values());
  }, [blocks]);

  return (
    <div className="bt-thin-scrollbar flex h-full w-full flex-col overflow-auto bg-[var(--background-color)]">
      {/* Top 32px Legend Bar (matching step_293_shot_2_live-auth-sched-panel-calendar.png) */}
      <div className="sticky top-0 z-[6] flex h-8 shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 text-[12px] text-[var(--paragraph-color)]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[2px] border border-dashed border-[var(--paragraph-color)]" />
            <span>Section</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[2px] bg-[var(--paragraph-color)]" />
            <span>Exam</span>
          </span>
        </div>
        <span className="truncate">
          All times are listed in China Standard Time (CST, UTC+8)
        </span>
      </div>

      {/* Sticky Weekday Row */}
      <div className="sticky top-8 z-[5] grid min-w-[920px] grid-cols-7 border-b border-[var(--border-color)] bg-[var(--background-color)] text-[12px] text-[var(--label-color)]">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="flex h-8 items-center justify-center border-r border-[var(--border-color)] last:border-r-0"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Month Sections */}
      <div className="min-w-[920px] flex-1">
        {months.map((m) => {
          const cells = buildMonthCells(m.year, m.monthIndex);
          return (
            <section key={`${m.year}-${m.monthIndex}`}>
              <div className="sticky top-16 z-[4] flex h-8 items-center border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)]">
                {m.name}
              </div>

              <div className="grid grid-cols-7">
                {cells.map((cell, idx) => {
                  const dayEvents = cell.inMonth
                    ? blocks.filter((b) => b.dayIndex === cell.weekdayMonZero)
                    : [];
                  const isExamDay =
                    cell.inMonth &&
                    m.examWeekDay !== undefined &&
                    cell.dayOfMonth >= m.examWeekDay &&
                    cell.dayOfMonth < m.examWeekDay + uniqueClasses.length;
                  const examItem =
                    isExamDay && m.examWeekDay !== undefined
                      ? uniqueClasses[cell.dayOfMonth - m.examWeekDay]
                      : null;

                  return (
                    <div
                      key={idx}
                      className="min-h-[118px] border-r border-b border-[var(--border-color)] p-1.5 last:border-r-0"
                    >
                      <div
                        className={`mb-1 text-right text-[12px] tabular-nums ${
                          cell.inMonth
                            ? "text-[var(--paragraph-color)]"
                            : "text-[var(--label-color)] opacity-50"
                        }`}
                      >
                        {cell.dayOfMonth}
                      </div>

                      <div className="flex flex-col gap-1">
                        {examItem && (
                          <div
                            className="truncate rounded-[3px] px-1.5 py-0.5 text-[11px] font-medium text-white"
                            style={{ backgroundColor: examItem.color }}
                          >
                            Final: {examItem.title}
                          </div>
                        )}
                        {!examItem &&
                          dayEvents.slice(0, 3).map((ev) => (
                            <div
                              key={ev.id}
                              className="truncate rounded-[3px] border border-dashed px-1.5 py-0.5 text-[11px] font-medium"
                              style={{
                                borderColor: getScheduleColorHex(ev.color),
                                color: getScheduleColorHex(ev.color),
                                backgroundColor: `color-mix(in srgb, ${getScheduleColorHex(ev.color)} 10%, transparent)`,
                              }}
                            >
                              {ev.title}
                            </div>
                          ))}
                        {!examItem && dayEvents.length > 3 && (
                          <div className="px-1 text-[10px] text-[var(--label-color)]">
                            +{dayEvents.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
