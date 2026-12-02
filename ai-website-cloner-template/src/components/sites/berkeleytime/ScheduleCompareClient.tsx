"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ThemePreference } from "@/lib/berkeleytime/types";
import {
  createDefaultSchedules,
  formatClassesAndUnits,
  getScheduleUnits,
  loadSchedules,
  subscribeScheduleSync,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import { WeeklyScheduleGrid } from "./WeeklyScheduleGrid";
import { ChevronDownIcon, CloseIcon } from "./icons";

interface ScheduleCompareClientProps {
  scheduleId: string;
}

export function ScheduleCompareClient({ scheduleId }: ScheduleCompareClientProps) {
  const [schedules, setSchedules] = useState<UserSchedule[]>(() =>
    createDefaultSchedules()
  );
  const [compareId, setCompareId] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("bt-theme") as ThemePreference | null;
      if (stored === "dark" || stored === "light") {
        document.body.setAttribute("data-theme", stored);
      } else if (stored === "system") {
        const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        document.body.setAttribute("data-theme", dark ? "dark" : "light");
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const sync = () => setSchedules(loadSchedules());
    const timer = window.setTimeout(sync, 0);
    const unsub = subscribeScheduleSync(sync);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  const leftSchedule = useMemo(
    () => schedules.find((s) => s.id === scheduleId) ?? schedules[0] ?? null,
    [schedules, scheduleId]
  );

  const otherSchedules = useMemo(
    () => schedules.filter((s) => s.id !== leftSchedule?.id),
    [schedules, leftSchedule?.id]
  );

  const rightSchedule = useMemo(
    () => (compareId ? schedules.find((s) => s.id === compareId) ?? null : null),
    [schedules, compareId]
  );

  return (
    <div className="flex h-dvh w-full flex-col md:flex-row overflow-hidden bg-[var(--background-color)]">
      {/* Left 50% Pane */}
      <section className="flex h-1/2 md:h-full w-full md:w-1/2 flex-col border-b md:border-b-0 md:border-r border-[var(--border-color)] overflow-hidden">
        {/* Left 56px Header */}
        <div className="flex h-[56px] shrink-0 items-center border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-4">
          <span className="truncate text-[15px] font-semibold text-[var(--heading-color)]">
            {leftSchedule?.name ?? "Schedule"}
          </span>
        </div>

        {/* Left 32px Context Bar */}
        <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 text-[12px] font-medium text-[var(--paragraph-color)]">
          <span>{leftSchedule?.semester ?? ""}</span>
          <span className="tabular-nums">
            {leftSchedule
              ? formatClassesAndUnits(
                  leftSchedule.classes.length,
                  getScheduleUnits(leftSchedule)
                )
              : "No classes, 0 unit"}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <WeeklyScheduleGrid schedule={leftSchedule} />
        </div>
      </section>

      {/* Right 50% Pane */}
      <section className="flex h-1/2 md:h-full w-full md:w-1/2 flex-col overflow-hidden">
        {/* Right 56px Header with Schedule Picker + Close button (matching step_312_shot_2) */}
        <div className="flex h-[56px] shrink-0 items-center gap-2.5 border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-3">
          <div className="relative flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className={`flex h-10 w-full items-center justify-between rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] cursor-pointer ${
                rightSchedule
                  ? "text-[var(--heading-color)]"
                  : "text-[var(--label-color)]"
              }`}
            >
              <span className="truncate">
                {rightSchedule
                  ? `${rightSchedule.name} (${rightSchedule.semester})`
                  : "Select a schedule to compare"}
              </span>
              <span className="ml-2 flex h-5 items-center border-l border-[var(--border-color)] pl-2.5 text-[var(--label-color)]">
                <ChevronDownIcon size={14} />
              </span>
            </button>

            {dropdownOpen && (
              <div
                className="bt-anim-dropdown-down absolute left-0 right-0 top-[calc(100%+4px)] z-[40] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                style={{ boxShadow: "var(--menu-shadow)" }}
              >
                {otherSchedules.length === 0 ? (
                  <div className="px-3 py-2 text-[13px] text-[var(--label-color)]">
                    No other schedules available
                  </div>
                ) : (
                  otherSchedules.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setCompareId(s.id);
                        setDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-[4px] px-3 py-2 text-left text-[13px] cursor-pointer ${
                        compareId === s.id
                          ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                          : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                      }`}
                    >
                      <span className="truncate">{s.name}</span>
                      <span className="shrink-0 text-[12px] text-[var(--label-color)]">
                        {s.semester}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <Link
            href={`/schedules/${leftSchedule?.id ?? scheduleId}`}
            aria-label="Close compare view"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
          >
            <CloseIcon size={14} />
          </Link>
        </div>

        {/* Right 32px Context Bar */}
        <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 text-[12px] font-medium text-[var(--paragraph-color)]">
          <span>{rightSchedule?.semester ?? ""}</span>
          <span className="tabular-nums">
            {rightSchedule
              ? formatClassesAndUnits(
                  rightSchedule.classes.length,
                  getScheduleUnits(rightSchedule)
                )
              : "No classes, 0 unit"}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <WeeklyScheduleGrid schedule={rightSchedule} />
        </div>
      </section>
    </div>
  );
}
