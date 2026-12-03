"use client";

import { CATALOG_DATA, getCourseDetail } from "./utils";
import { getSisWindow } from "./plan-logic";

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
  locked?: boolean;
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
  semester: string; // e.g. "Fall 2026"
  classes: ScheduledClassEntry[];
  events: CustomScheduleEvent[];
  isActivePlan?: boolean;
  updatedAt: string;
}

export interface ScheduleHistorySnapshot {
  id: string;
  label: string;
  timestamp: string;
  schedules: UserSchedule[];
}

const SCHEDULES_STORAGE_KEY = "pp-schedules-v1";
const HISTORY_STORAGE_KEY = "pp-history-v1";
const RELEASED_SEATS_KEY = "pp-released-seats-v1";
const PREVIEW_TIP_SEEN_KEY = "pp-preview-tip-seen-v1";
const AUTH_STORAGE_KEY = "pp-demo-auth";
const SYNC_EVENT = "pp-schedules-updated";

export function getBaseClassesForTerm(semester: string): ScheduledClassEntry[] {
  const findId = (subj: string, num: string, sec = "A", sem = "Fall", yr = 2026) =>
    CATALOG_DATA.courses.find(
      (c) =>
        c.subject === subj &&
        c.courseNumber === num &&
        c.number === sec &&
        c.semester === sem &&
        c.year === yr
    )?.id ?? null;

  if (semester === "Spring 2027") {
    const spCsc3180 = findId("CSC", "3180", "A", "Spring", 2027);
    const spCsc4120 = findId("CSC", "4120", "B", "Spring", 2027);
    const spDda3020 = findId("DDA", "3020", "B", "Spring", 2027);
    const springClasses: ScheduledClassEntry[] = [];
    if (spCsc3180) springClasses.push({ courseId: spCsc3180, color: "blue", locked: true, selectedSectionId: null });
    if (spCsc4120) springClasses.push({ courseId: spCsc4120, color: "purple", selectedSectionId: null });
    if (spDda3020) springClasses.push({ courseId: spDda3020, color: "green", selectedSectionId: null });
    return springClasses;
  }

  // Default Fall 2026: 5 base classes aligned with CSC4130-Team4-Final/app/src/data/catalog.ts
  const csc4130 = findId("CSC", "4130", "A");
  const csc3170 = findId("CSC", "3170", "A");
  const eng2001 = findId("ENG", "2001", "A");
  const cec3000 = findId("CEC", "3000", "A");
  const gea2000 = findId("GEA", "2000", "A");

  const baseClasses: ScheduledClassEntry[] = [];
  if (csc4130) baseClasses.push({ courseId: csc4130, color: "blue", selectedSectionId: null });
  if (csc3170) baseClasses.push({ courseId: csc3170, color: "gray", locked: true, selectedSectionId: null });
  if (eng2001) baseClasses.push({ courseId: eng2001, color: "purple", selectedSectionId: null });
  if (cec3000) baseClasses.push({ courseId: cec3000, color: "cyan", selectedSectionId: null });
  if (gea2000) baseClasses.push({ courseId: gea2000, color: "orange", selectedSectionId: null });
  return baseClasses;
}

export function createDefaultSchedules(): UserSchedule[] {
  const findId = (subj: string, num: string, sec = "A", sem = "Fall", yr = 2026) =>
    CATALOG_DATA.courses.find(
      (c) =>
        c.subject === subj &&
        c.courseNumber === num &&
        c.number === sec &&
        c.semester === sem &&
        c.year === yr
    )?.id ?? null;

  // 5 base classes aligned with CSC4130-Team4-Final/app/src/data/catalog.ts
  const csc4130 = findId("CSC", "4130", "A");
  const csc3170 = findId("CSC", "3170", "A");
  const eng2001 = findId("ENG", "2001", "A");
  const cec3000 = findId("CEC", "3000", "A");
  const gea2000 = findId("GEA", "2000", "A");

  const csc3150A = findId("CSC", "3150", "A");
  const csc3150B = findId("CSC", "3150", "B");

  const baseClasses: ScheduledClassEntry[] = [];
  if (csc4130) baseClasses.push({ courseId: csc4130, color: "blue", selectedSectionId: null });
  if (csc3170) baseClasses.push({ courseId: csc3170, color: "gray", locked: true, selectedSectionId: null });
  if (eng2001) baseClasses.push({ courseId: eng2001, color: "purple", selectedSectionId: null });
  if (cec3000) baseClasses.push({ courseId: cec3000, color: "cyan", selectedSectionId: null });
  if (gea2000) baseClasses.push({ courseId: gea2000, color: "orange", selectedSectionId: null });

  const optionAClasses: ScheduledClassEntry[] = baseClasses.map((c) => ({ ...c }));
  if (csc3150A) {
    optionAClasses.push({ courseId: csc3150A, color: "green", selectedSectionId: null });
  }

  const optionBClasses: ScheduledClassEntry[] = baseClasses.map((c) => ({ ...c }));
  if (csc3150B) {
    optionBClasses.push({ courseId: csc3150B, color: "green", selectedSectionId: null });
  }

  const spCsc3180 = findId("CSC", "3180", "A", "Spring", 2027);
  const spCsc4120 = findId("CSC", "4120", "B", "Spring", 2027);
  const spDda3020 = findId("DDA", "3020", "B", "Spring", 2027);
  const springClasses: ScheduledClassEntry[] = [];
  if (spCsc3180) springClasses.push({ courseId: spCsc3180, color: "blue", selectedSectionId: null });
  if (spCsc4120) springClasses.push({ courseId: spCsc4120, color: "purple", selectedSectionId: null });
  if (spDda3020) springClasses.push({ courseId: spDda3020, color: "green", selectedSectionId: null });

  return [
    {
      id: "fall-2026-main",
      name: "Fall 2026 · My Plan",
      semester: "Fall 2026",
      classes: baseClasses,
      events: [],
      isActivePlan: true,
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "fall-2026-option-a",
      name: "Option 1 · CSC 3150 #A",
      semester: "Fall 2026",
      classes: optionAClasses,
      events: [],
      updatedAt: "2026-12-01T09:30:00.000Z",
    },
    {
      id: "fall-2026-option-b",
      name: "Option 2 · CSC 3150 #B",
      semester: "Fall 2026",
      classes: optionBClasses,
      events: [],
      updatedAt: "2026-12-01T09:00:00.000Z",
    },
    {
      id: "spring-2027-draft",
      name: "Spring 2027 · Draft",
      semester: "Spring 2027",
      classes: springClasses,
      events: [],
      updatedAt: "2026-11-28T12:00:00.000Z",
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
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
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

export function getActiveSchedule(schedules?: UserSchedule[]): UserSchedule | null {
  const list = schedules ?? loadSchedules();
  return list.find((s) => s.isActivePlan) ?? list[0] ?? null;
}

export function loadHistoryStack(): ScheduleHistorySnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ScheduleHistorySnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushScheduleHistory(label: string, previousSchedules: UserSchedule[]): void {
  if (typeof window === "undefined") return;
  try {
    const stack = loadHistoryStack();
    const snapshot: ScheduleHistorySnapshot = {
      id: `hist-${Date.now()}`,
      label,
      timestamp: new Date().toISOString(),
      schedules: JSON.parse(JSON.stringify(previousSchedules)) as UserSchedule[],
    };
    const next = [snapshot, ...stack].slice(0, 12);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function popScheduleHistory(): ScheduleHistorySnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const stack = loadHistoryStack();
    if (stack.length === 0) return null;
    const [latest, ...rest] = stack;
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(rest));
    saveSchedules(latest.schedules);
    return latest;
  } catch {
    return null;
  }
}

export function loadReleasedSeats(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(RELEASED_SEATS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function releaseOneSeat(courseId: string): Record<string, number> {
  const current = loadReleasedSeats();
  const next = { ...current, [courseId]: (current[courseId] ?? 0) + 1 };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RELEASED_SEATS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(SYNC_EVENT));
    } catch {
      // ignore
    }
  }
  return next;
}

export function unreleaseOneSeat(courseId: string): Record<string, number> {
  const current = loadReleasedSeats();
  const next = { ...current };
  const prev = next[courseId] ?? 0;
  if (prev <= 1) {
    delete next[courseId];
  } else {
    next[courseId] = prev - 1;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RELEASED_SEATS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(SYNC_EVENT));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadPreviewTipSeen(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(PREVIEW_TIP_SEEN_KEY) === "1";
  } catch {
    return true;
  }
}

export function savePreviewTipSeen(seen: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (seen) {
      window.localStorage.setItem(PREVIEW_TIP_SEEN_KEY, "1");
    } else {
      window.localStorage.removeItem(PREVIEW_TIP_SEEN_KEY);
    }
  } catch {
    // ignore
  }
}

export function loadSignedIn(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
    // Default signed-in for zero-friction reviewer access unless explicitly signed out ("0")
    if (stored === null) return true;
    return stored === "1";
  } catch {
    return true;
  }
}

export function saveSignedIn(signedIn: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, signedIn ? "1" : "0");
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function resetAllDemoData(): void {
  if (typeof window === "undefined") return;
  try {
    const defaults = createDefaultSchedules();
    window.localStorage.setItem(SCHEDULES_STORAGE_KEY, JSON.stringify(defaults));
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    window.localStorage.removeItem(RELEASED_SEATS_KEY);
    window.localStorage.removeItem(PREVIEW_TIP_SEEN_KEY);
    window.localStorage.removeItem("pp-gradtrak-v1");
    window.localStorage.removeItem("pp-bookmarks");
    window.localStorage.removeItem("pp-alerts");
    window.localStorage.setItem(AUTH_STORAGE_KEY, "1");
    window.dispatchEvent(new Event(SYNC_EVENT));
    window.dispatchEvent(new CustomEvent("pp-bookmarks-updated"));
    window.dispatchEvent(new CustomEvent("pp-alerts-updated"));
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
  const targetTerm = course ? `${course.semester} ${course.year}` : "Fall 2026";

  let target =
    schedules.find((s) => s.isActivePlan && s.semester === targetTerm) ??
    schedules.find((s) => s.semester === targetTerm) ??
    schedules[0];

  if (!target) {
    target = {
      id: `sched-${Date.now()}`,
      name: `${targetTerm} · My Plan`,
      semester: targetTerm,
      classes: [],
      events: [],
      isActivePlan: true,
      updatedAt: new Date().toISOString(),
    };
    schedules.unshift(target);
  }

  pushScheduleHistory(`Updated ${target.name}`, schedules);

  const exists = target.classes.some((c) => c.courseId === courseId);
  if (exists) {
    target.classes = target.classes.filter((c) => c.courseId !== courseId);
  } else {
    const nextColor =
      SCHEDULE_COLORS[(target.classes.length + 1) % SCHEDULE_COLORS.length].id;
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
  locked?: boolean;
  isPreview?: boolean;
  isReplaced?: boolean;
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
          title: `${course.subject} ${course.courseNumber} #${course.number}`,
          subtitle: m.location ? m.location : "Lecture",
          dayIndex: dIdx,
          startMin: sMin,
          endMin: eMin,
          color: entry.color,
          hidden: Boolean(entry.hidden),
          locked: Boolean(entry.locked),
          kind: "class",
          courseId: entry.courseId,
        });
      });
    });

    // Selected tutorial / lab section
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
              locked: Boolean(entry.locked),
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

function addDaysYmd(ymd: string, delta: number): string {
  const y = parseInt(ymd.slice(0, 4), 10);
  const m = parseInt(ymd.slice(4, 6), 10) - 1;
  const d = parseInt(ymd.slice(6, 8), 10);
  const dt = new Date(Date.UTC(y, m, d + delta));
  const pad2 = (n: number) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}`;
}

export function generateScheduleIcs(schedule: UserSchedule): string {
  const blocks = buildCalendarBlocks(schedule).filter((b) => !b.hidden);
  const byDay = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
  const sisWindow = getSisWindow(schedule.semester);
  const startMonday = sisWindow.startMonday;

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const fmtTime = (mins: number) => `${pad2(Math.floor(mins / 60))}${pad2(mins % 60)}00`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PlanPlayground//CUHK-SZ Scheduler//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:PlanPlayground (${schedule.name})`,
    "X-WR-TIMEZONE:Asia/Shanghai",
  ];

  blocks.forEach((blk, idx) => {
    const startDate = addDaysYmd(startMonday, blk.dayIndex);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${schedule.id}-${idx}@planplayground.cuhksz`,
      `SUMMARY:${blk.title}`,
      `LOCATION:${blk.subtitle}`,
      `DESCRIPTION:${blk.locked ? "Locked compulsory class." : "Planned in PlanPlayground (still requires SIS registration)."}`,
      `DTSTART;TZID=Asia/Shanghai:${startDate}T${fmtTime(blk.startMin)}`,
      `DTEND;TZID=Asia/Shanghai:${startDate}T${fmtTime(blk.endMin)}`,
      `RRULE:FREQ=WEEKLY;COUNT=14;BYDAY=${byDay[blk.dayIndex]}`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
