"use client";

import { useMemo } from "react";
import {
  buildCalendarBlocks,
  getScheduleColorHex,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";

interface MiniCalendarPreviewProps {
  schedule: UserSchedule;
}

// 8 AM (480) to 9 PM (1260) = 13 hours * 14px = 182px
const START_MIN = 8 * 60;
const END_MIN = 21 * 60;
const HOUR_H = 14;
const HOURS = Array.from({ length: 13 }, (_, i) => i);

export function MiniCalendarPreview({ schedule }: MiniCalendarPreviewProps) {
  const blocks = useMemo(() => buildCalendarBlocks(schedule), [schedule]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--background-color)]">
      <div className="grid flex-1 grid-cols-5 border-b border-[var(--border-color)]">
        {[0, 1, 2, 3, 4].map((dayIdx) => {
          const dayBlocks = blocks.filter((b) => b.dayIndex === dayIdx);
          return (
            <div
              key={dayIdx}
              className="relative border-r border-[var(--border-color)] last:border-r-0"
              style={{ height: HOURS.length * HOUR_H }}
            >
              {HOURS.map((h) => (
                <div
                  key={h}
                  className={h > 0 ? "border-t border-[var(--border-color)]/60" : ""}
                  style={{ height: HOUR_H }}
                />
              ))}

              {dayBlocks.map((blk) => {
                const top =
                  ((Math.max(START_MIN, blk.startMin) - START_MIN) / 60) * HOUR_H;
                const height = Math.max(
                  10,
                  ((Math.min(END_MIN, blk.endMin) - Math.max(START_MIN, blk.startMin)) /
                    60) *
                    HOUR_H
                );
                return (
                  <div
                    key={blk.id}
                    className="absolute inset-x-[2px] z-[2] overflow-hidden rounded-[2px] px-1 py-0.5 text-[9px] font-medium leading-tight text-white"
                    style={{
                      top,
                      height,
                      backgroundColor: getScheduleColorHex(blk.color),
                      opacity: blk.hidden ? 0.35 : 0.95,
                    }}
                  >
                    <div className="truncate">{blk.title}</div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
