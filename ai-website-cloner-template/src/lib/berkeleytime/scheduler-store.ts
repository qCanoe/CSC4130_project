"use client";

import { CATALOG_DATA, getCourseDetail } from "./utils";

export type ScheduleColor =
  | "gray"
  | "blue"
  | "purple"
  | "green"
  | "orange"
  | "red"
  | "pink"
  | "cyan";

export const SCHEDULE_COLORS: ReadonlyArray<{
  id: ScheduleColor;
  label: string;
  bg: string;
  dot: string;
}> = [
  { id: "gray", label: "Gray", bg: "#71717a", dot: "#a1a1aa" },
  { id: "blue", label: "Blue", bg: "#3b82f6", dot: "#3b82f6" },
  { id: "purple", label: "Violet", bg: "#8b5cf6", dot: "#8b5cf6" },
  { id: "green", label: "Emerald", bg: "#10b981", dot: "#10b981" },
  { id: "orange", label: "Amber", bg: "#f97316", dot: "#f97316" },
  { id: "red", label: "Rose", bg: "#ef4444", dot: "#ef4444" },
  { id: "cyan", label: "Cyan", bg: "#06b6d4", dot: "#06b6d4" },
  { id: "pink", label: "Pink", bg: "#ec4899", dot: "#ec4899" },
];

export function getScheduleColorHex(color: ScheduleColor): string {
  return SCHEDULE_COLORS.find((c) => c.id === color)?.bg ?? "#3b82f6";
}

export interface ScheduledClassEntry {
  courseId: string;
  color: ScheduleColor;
  hidden?: boolean;
  selectedSectionId?: string | null;
}

export interface CustomScheduleEvent {
  id: string;
  title: string;
  description?: string;
  days: boolean[]; // [M, Tu, W, Th, F, Sa, Su]
  startTime: string; // "HH:MM:SS"
  endTime: string;
  color: ScheduleColor;
  location?: string;
  hidden?: boolean;
}

export interface UserSchedule {
  id: string;
  name: string;
  semester: string; // e.g. "Spring 2027"
  classes: ScheduledClassEntry[];
  events: CustomScheduleEvent[];
  updatedAt: string;
}

const SCHEDULES_STORAGE_KEY = "bt-schedules-v1";
const AUTH_STORAGE_KEY = "bt-demo-auth";
const SYNC_EVENT = "bt-schedules-updated";

export function createDefaultSchedules(): UserSchedule[] {
  const findId = (subj: string, num: string, sem = "Spring") =>
    CATALOG_DATA.courses.find(
      (c) =>
        c.subject === subj &&
        c.courseNumber === num &&
        c.semester === sem
    )?.id ?? null;

  const cs61b = findId("COMPSCI", "61B");
  const data8 = findId("DATA", "C8");
  const espm50 = findId("ESPM", "50AC");
  const math54 = findId("MATH", "54");
  const econ1 = findId("ECON", "1");
  const cs61a = findId("COMPSCI", "61A");

  const mainClasses: ScheduledClassEntry[] = [];
  if (cs61b) {
    const d = getCourseDetail(CATALOG_DATA.courses.find((c) => c.id === cs61b)!);
    mainClasses.push({
      courseId: cs61b,
      color: "blue",
      selectedSectionId: d.sections[0]?.sectionId ?? null,
    });
  }
  if (data8) {
    mainClasses.push({ courseId: data8, color: "purple", selectedSectionId: null });
  }
  if (espm50) {
    const d = getCourseDetail(CATALOG_DATA.courses.find((c) => c.id === espm50)!);
    mainClasses.push({
      courseId: espm50,
      color: "green",
      selectedSectionId: d.sections[0]?.sectionId ?? null,
    });
  }

  const backupClasses: ScheduledClassEntry[] = [];
  if (math54) backupClasses.push({ courseId: math54, color: "orange", selectedSectionId: null });
  if (econ1) backupClasses.push({ courseId: econ1, color: "pink", selectedSectionId: null });
  if (cs61a) backupClasses.push({ courseId: cs61a, color: "blue", selectedSectionId: null });

  const fallFirst = CATALOG_DATA.courses.filter((c) => c.semester === "Fall").slice(0, 2);
  const fallClasses: ScheduledClassEntry[] = fallFirst.map((c, i) => ({
    courseId: c.id,
    color: i === 0 ? "purple" : "green",
    selectedSectionId: null,
  }));

  return [
    {
      id: "spring-2027-main",
      name: "Spring 2027 Main",
      semester: "Spring 2027",
      classes: mainClasses,
      events: [
        {
          id: "evt-study",
          title: "CS 61B Office Hours",
          days: [false, true, false, true, false, false, false],
          startTime: "16:00:00",
          endTime: "17:30:00",
          color: "orange",
          location: "Soda Hall 273",
        },
      ],
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "spring-2027-backup",
      name: "Backup Plan B",
      semester: "Spring 2027",
      classes: backupClasses,
      events: [],
      updatedAt: "2026-12-01T09:00:00.000Z",
    },
    {
      id: "fall-2026-plan",
      name: "Fall 2026 Schedule",
      semester: "Fall 2026",
      classes: fallClasses,
      events: [],
      updatedAt: "2026-11-15T12:00:00.000Z",
    },
  ];
}

export function loadSchedules(): UserSchedule[] {
  if (typeof window === "undefined") return createDefaultSchedules();
  try {
    const raw = window.localStorage.getItem(SCHEDULES_STORAGE_KEY);
    if (!raw) {
      const defaults = createDefaultSchedules();
      window.localStorage.setItem(SCHEDULES_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw) as UserSchedule[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore storage errors
  }
  return createDefaultSchedules();
}

export function saveSchedules(schedules: UserSchedule[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SCHEDULES_STORAGE_KEY, JSON.stringify(schedules));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function loadSignedIn(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveSignedIn(signedIn: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (signedIn) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, "1");
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function subscribeScheduleSync(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(SYNC_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(SYNC_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function toggleCourseInPrimarySchedule(courseId: string): {
  added: boolean;
  scheduleName: string;
} {
  const schedules = loadSchedules();
  const course = CATALOG_DATA.courses.find((c) => c.id === courseId);
  const targetTerm = course ? `${course.semester} ${course.year}` : "Spring 2027";

  let target =
    schedules.find((s) => s.semester === targetTerm) ?? schedules[0];
  if (!target) {
    target = {
      id: `sched-${Date.now()}`,
      name: `${targetTerm} Schedule`,
      semester: targetTerm,
      classes: [],
      events: [],
      updatedAt: new Date().toISOString(),
    };
    schedules.unshift(target);
  }

  const exists = target.classes.some((c) => c.courseId === courseId);
  if (exists) {
    target.classes = target.classes.filter((c) => c.courseId !== courseId);
  } else {
    const nextColor =
      SCHEDULE_COLORS[target.classes.length % SCHEDULE_COLORS.length].id;
    target.classes = [
      ...target.classes,
      { courseId, color: nextColor, selectedSectionId: null },
    ];
  }
  target.updatedAt = new Date().toISOString();
  saveSchedules(schedules);
  return { added: !exists, scheduleName: target.name };
}

export interface CalendarRenderBlock {
  id: string;
  title: string;
  subtitle: string;
  dayIndex: number; // 0=Mon .. 6=Sun
  startMin: number; // minutes from midnight
  endMin: number;
  color: ScheduleColor;
  hidden: boolean;
  kind: "class" | "section" | "event";
  courseId?: string;
  eventId?: string;
}

export function parseTimeToMinutes(t: string | null | undefined): number | null {
  if (!t) return null;
  const parts = t.split(":");
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1] || "0", 10);
  if (Number.isNaN(h)) return null;
  return h * 60 + (Number.isNaN(m) ? 0 : m);
}

export function buildCalendarBlocks(schedule: UserSchedule): CalendarRenderBlock[] {
  const blocks: CalendarRenderBlock[] = [];

  for (const entry of schedule.classes) {
    const course = CATALOG_DATA.courses.find((c) => c.id === entry.courseId);
    if (!course) continue;
    const detail = getCourseDetail(course);

    // Primary lecture meetings
    detail.primaryMeetings.forEach((m, mIdx) => {
      const sMin = parseTimeToMinutes(m.startTime);
      const eMin = parseTimeToMinutes(m.endTime);
      if (sMin === null || eMin === null || eMin <= sMin) return;
      m.days.forEach((active, dIdx) => {
        if (!active) return;
        blocks.push({
          id: `${entry.courseId}-lec-${mIdx}-${dIdx}`,
          title: `${course.subject} ${course.courseNumber}`,
          subtitle: m.location ? m.location : "Lecture",
          dayIndex: dIdx,
          startMin: sMin,
          endMin: eMin,
          color: entry.color,
          hidden: Boolean(entry.hidden),
          kind: "class",
          courseId: entry.courseId,
        });
      });
    });

    // Selected discussion / lab section
    if (entry.selectedSectionId) {
      const sec = detail.sections.find((s) => s.sectionId === entry.selectedSectionId);
      if (sec) {
        sec.meetings.forEach((m, mIdx) => {
          const sMin = parseTimeToMinutes(m.startTime);
          const eMin = parseTimeToMinutes(m.endTime);
          if (sMin === null || eMin === null || eMin <= sMin) return;
          m.days.forEach((active, dIdx) => {
            if (!active) return;
            blocks.push({
              id: `${entry.courseId}-sec-${sec.sectionId}-${mIdx}-${dIdx}`,
              title: `${course.subject} ${course.courseNumber} (${sec.component} ${sec.number})`,
              subtitle: m.location ? m.location : sec.component,
              dayIndex: dIdx,
              startMin: sMin,
              endMin: eMin,
              color: entry.color,
              hidden: Boolean(entry.hidden),
              kind: "section",
              courseId: entry.courseId,
            });
          });
        });
      }
    }
  }

  for (const evt of schedule.events) {
    const sMin = parseTimeToMinutes(evt.startTime);
    const eMin = parseTimeToMinutes(evt.endTime);
    if (sMin === null || eMin === null || eMin <= sMin) continue;
    evt.days.forEach((active, dIdx) => {
      if (!active) return;
      blocks.push({
        id: `${evt.id}-${dIdx}`,
        title: evt.title,
        subtitle: evt.location || "Custom event",
        dayIndex: dIdx,
        startMin: sMin,
        endMin: eMin,
        color: evt.color,
        hidden: Boolean(evt.hidden),
        kind: "event",
        eventId: evt.id,
      });
    });
  }

  return blocks;
}

export function getScheduleUnits(schedule: UserSchedule): number {
  let total = 0;
  for (const entry of schedule.classes) {
    if (entry.hidden) continue;
    const course = CATALOG_DATA.courses.find((c) => c.id === entry.courseId);
    if (course) total += course.unitsMax || course.unitsMin;
  }
  return total;
}

export function formatClassesAndUnits(classCount: number, units: number): string {
  const cLabel = classCount === 1 ? "1 class" : `${classCount} classes`;
  const uLabel = units === 1 || units === 0 ? `${units} unit` : `${units} units`;
  return `${cLabel}, ${uLabel}`;
}

export function generateScheduleIcs(schedule: UserSchedule): string {
  const blocks = buildCalendarBlocks(schedule).filter((b) => !b.hidden);
  const byDay = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
  const isFall = schedule.semester.startsWith("Fall");
  const startDate = isFall ? "20260826" : "20270119";
  const untilDate = isFall ? "20261211T235959Z" : "20270507T235959Z";

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const fmtTime = (mins: number) => `${pad2(Math.floor(mins / 60))}${pad2(mins % 60)}00`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Berkeleytime//Scheduler//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:" + schedule.name,
    "X-WR-TIMEZONE:America/Los_Angeles",
  ];

  blocks.forEach((blk, idx) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${schedule.id}-${idx}@berkeleytime.com`,
      `SUMMARY:${blk.title}`,
      `LOCATION:${blk.subtitle}`,
      `DTSTART;TZID=America/Los_Angeles:${startDate}T${fmtTime(blk.startMin)}`,
      `DTEND;TZID=America/Los_Angeles:${startDate}T${fmtTime(blk.endMin)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay[blk.dayIndex]};UNTIL=${untilDate}`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
