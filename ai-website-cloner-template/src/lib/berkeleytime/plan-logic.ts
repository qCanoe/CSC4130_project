/* Pure scheduling, conflict detection, trade-off & comparison logic for PlanPlayground (CUHK-SZ). */

import type { CatalogCourse, CourseDetailData, MeetingSlot } from "./types";
import type { UserSchedule } from "./scheduler-store";
import { formatMeetingTime, toMinutes } from "./format-utils";
import {
  getCatalogCourseById,
  getCourseDetail,
  getSiblingCourses,
} from "./catalog-store";

export interface SisWindowInfo {
  term: string;
  window: string;
  opens: string;
  startMonday: string; // YYYYMMDD
}

export const SIS_WINDOWS: Record<string, SisWindowInfo> = {
  "Fall 2026": {
    term: "Fall 2026",
    window: "2026.11.18 09:00 – 2026.11.25 17:00",
    opens: "2026.11.18 at 09:00",
    startMonday: "20260907",
  },
  "Spring 2027": {
    term: "Spring 2027",
    window: "2026.12.20 09:00 – 2026.12.27 17:00",
    opens: "2026.12.20 at 09:00",
    startMonday: "20270111",
  },
};

export function getSisWindow(semester: string): SisWindowInfo {
  return (
    SIS_WINDOWS[semester] ?? {
      term: semester,
      window: "2026.11.18 09:00 – 2026.11.25 17:00",
      opens: "2026.11.18 at 09:00",
      startMonday: "20260907",
    }
  );
}

const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const HALF_SLOTS: ReadonlyArray<{ label: string; start: number; end: number }> = [
  { label: "morning", start: 8 * 60, end: 12 * 60 + 30 },
  { label: "afternoon", start: 12 * 60 + 30, end: 18 * 60 },
];

export function timeToMinutes(t: string | null | undefined): number | null {
  return toMinutes(t);
}

export function formatMinutes24(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export interface TimeInterval {
  dayIndex: number; // 0=Mon..6=Sun
  startMin: number;
  endMin: number;
}

export function extractMeetingIntervals(meetings: MeetingSlot[]): TimeInterval[] {
  const out: TimeInterval[] = [];
  for (let i = 0; i < meetings.length; i++) {
    const m = meetings[i];
    const s = timeToMinutes(m.startTime);
    const e = timeToMinutes(m.endTime);
    if (s === null || e === null || e <= s) continue;
    for (let dIdx = 0; dIdx < m.days.length; dIdx++) {
      if (m.days[dIdx]) out.push({ dayIndex: dIdx, startMin: s, endMin: e });
    }
  }
  return out;
}

const courseIntervalCache = new WeakMap<CatalogCourse, TimeInterval[]>();

export function getCoursePrimaryIntervals(course: CatalogCourse): TimeInterval[] {
  let cached = courseIntervalCache.get(course);
  if (!cached) {
    cached = extractMeetingIntervals(course.meetings);
    courseIntervalCache.set(course, cached);
  }
  return cached;
}

export interface LockedIntervalEntry {
  courseId: string;
  subject: string;
  courseNumber: string;
  code: string;
  intervals: TimeInterval[];
}

export function getScheduleLockedIntervals(
  schedule: UserSchedule | null
): LockedIntervalEntry[] {
  if (!schedule) return [];
  const locked: LockedIntervalEntry[] = [];
  for (let i = 0; i < schedule.classes.length; i++) {
    const entry = schedule.classes[i];
    if (entry.hidden || !entry.locked) continue;
    const existing = getCatalogCourseById(entry.courseId);
    if (!existing) continue;
    const intervals = [...getCoursePrimaryIntervals(existing)];
    if (entry.selectedSectionId) {
      const d = getCourseDetail(existing);
      const sec = d.sections.find((s) => s.sectionId === entry.selectedSectionId);
      if (sec) intervals.push(...extractMeetingIntervals(sec.meetings));
    }
    if (intervals.length > 0) {
      locked.push({
        courseId: existing.id,
        subject: existing.subject,
        courseNumber: existing.courseNumber,
        code: `${existing.subject} ${existing.courseNumber}`,
        intervals,
      });
    }
  }
  return locked;
}

export function findLockedConflictCodeFast(
  lockedEntries: ReadonlyArray<LockedIntervalEntry>,
  candidateCourse: CatalogCourse
): string | null {
  if (lockedEntries.length === 0) return null;
  const candIntervals = getCoursePrimaryIntervals(candidateCourse);
  if (candIntervals.length === 0) return null;

  for (let i = 0; i < lockedEntries.length; i++) {
    const locked = lockedEntries[i];
    if (locked.courseId === candidateCourse.id) continue;
    if (
      locked.subject === candidateCourse.subject &&
      locked.courseNumber === candidateCourse.courseNumber
    ) {
      continue;
    }
    for (let c = 0; c < candIntervals.length; c++) {
      const ci = candIntervals[c];
      for (let e = 0; e < locked.intervals.length; e++) {
        const ei = locked.intervals[e];
        if (ci.dayIndex === ei.dayIndex && ci.startMin < ei.endMin && ei.startMin < ci.endMin) {
          return locked.code;
        }
      }
    }
  }
  return null;
}

export function intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean {
  return a.dayIndex === b.dayIndex && a.startMin < b.endMin && b.startMin < a.endMin;
}

export function getEffectiveOpenSeats(
  course: CatalogCourse,
  releasedSeats: Record<string, number> = {}
): number {
  const baseOpen = Math.max(0, course.maxEnroll - course.enrolledCount);
  return baseOpen + (releasedSeats[course.id] ?? 0);
}

export interface SeatSummary {
  openSeats: number;
  isFull: boolean;
  isLowSeats: boolean;
  waitlistedCount: number;
  releasedExtra: number;
  label: string;
}

export function getSeatSummary(
  course: CatalogCourse,
  detail?: CourseDetailData | null,
  releasedSeats: Record<string, number> = {}
): SeatSummary {
  const rawWaitlist =
    detail !== undefined && detail !== null
      ? detail.waitlistedCount ?? 0
      : course.waitlistedCount ?? getCourseDetail(course).waitlistedCount ?? 0;
  const releasedExtra = releasedSeats[course.id] ?? 0;
  const openSeats = getEffectiveOpenSeats(course, releasedSeats);
  const isFull = openSeats <= 0;
  const isLowSeats = !isFull && openSeats <= 3;
  const waitlistedCount = Math.max(0, rawWaitlist - releasedExtra);
  const label = isFull
    ? waitlistedCount > 0
      ? `Full · ${waitlistedCount} on waitlist`
      : "Full · 0 seats"
    : openSeats === 1
      ? "1 seat left"
      : `${openSeats} seats left`;

  return {
    openSeats,
    isFull,
    isLowSeats,
    waitlistedCount,
    releasedExtra,
    label,
  };
}

export interface ConflictInfo {
  conflictingId: string;
  conflictingCode: string;
  conflictingTitle: string;
  isLocked: boolean;
  dayIndex: number;
  dayLabel: string;
  overlapStartMin: number;
  overlapEndMin: number;
  timeRange: string;
  summary: string;
}

/**
 * Detects time overlaps between `candidateCourse` (and optional tutorial/lab section)
 * and existing visible classes/events in `schedule`.
 * Automatically ignores other sections of the exact same course (subject + courseNumber)
 * when evaluating swaps.
 */
export function detectScheduleConflicts(
  schedule: UserSchedule | null,
  candidateCourse: CatalogCourse,
  candidateSectionId?: string | null,
  ignoreSameCourse = true
): ConflictInfo[] {
  if (!schedule) return [];
  const candIntervals: TimeInterval[] = [...getCoursePrimaryIntervals(candidateCourse)];
  if (candidateSectionId) {
    const candDetail = getCourseDetail(candidateCourse);
    const sec = candDetail.sections.find((s) => s.sectionId === candidateSectionId);
    if (sec) candIntervals.push(...extractMeetingIntervals(sec.meetings));
  }

  const conflicts: ConflictInfo[] = [];

  for (const entry of schedule.classes) {
    if (entry.hidden) continue;
    const existing = getCatalogCourseById(entry.courseId);
    if (!existing) continue;
    if (entry.courseId === candidateCourse.id) continue;
    if (
      ignoreSameCourse &&
      existing.subject === candidateCourse.subject &&
      existing.courseNumber === candidateCourse.courseNumber
    ) {
      continue;
    }

    const existingIntervals = [...getCoursePrimaryIntervals(existing)];
    if (entry.selectedSectionId) {
      const existingDetail = getCourseDetail(existing);
      const sec = existingDetail.sections.find((s) => s.sectionId === entry.selectedSectionId);
      if (sec) existingIntervals.push(...extractMeetingIntervals(sec.meetings));
    }

    for (const ci of candIntervals) {
      for (const ei of existingIntervals) {
        if (intervalsOverlap(ci, ei)) {
          const overlapStartMin = Math.max(ci.startMin, ei.startMin);
          const overlapEndMin = Math.min(ci.endMin, ei.endMin);
          const dayLabel = DAYS_SHORT[ci.dayIndex] ?? "Day";
          const timeRange = `${formatMinutes24(overlapStartMin)}–${formatMinutes24(overlapEndMin)}`;
          const code = `${existing.subject} ${existing.courseNumber}`;
          conflicts.push({
            conflictingId: existing.id,
            conflictingCode: code,
            conflictingTitle: existing.title,
            isLocked: Boolean(entry.locked),
            dayIndex: ci.dayIndex,
            dayLabel,
            overlapStartMin,
            overlapEndMin,
            timeRange,
            summary: entry.locked
              ? `Overlaps locked ${code} · ${dayLabel} ${timeRange}`
              : `Overlaps ${code} · ${dayLabel} ${timeRange}`,
          });
        }
      }
    }
  }

  // Deduplicate by conflictingId + day + start
  const seen = new Set<string>();
  return conflicts.filter((c) => {
    const k = `${c.conflictingId}-${c.dayIndex}-${c.overlapStartMin}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Detect all pairwise overlaps currently inside a schedule */
export function getScheduleConflictPairs(schedule: UserSchedule | null): ConflictInfo[] {
  if (!schedule) return [];
  const out: ConflictInfo[] = [];
  for (const entry of schedule.classes) {
    if (entry.hidden) continue;
    const course = getCatalogCourseById(entry.courseId);
    if (!course) continue;
    const found = detectScheduleConflicts(schedule, course, entry.selectedSectionId, false);
    out.push(...found);
  }
  const seen = new Set<string>();
  return out.filter((c) => {
    const k = `${c.dayIndex}-${c.overlapStartMin}-${c.overlapEndMin}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** 10-element boolean array for Mon..Fri (morning, afternoon): true if busy */
export function computeHalfDayBusy(
  schedule: UserSchedule | null,
  extraCourse?: CatalogCourse | null,
  replaceSameCourse = true
): boolean[] {
  const intervals: TimeInterval[] = [];

  if (schedule) {
    for (const entry of schedule.classes) {
      if (entry.hidden) continue;
      const c = getCatalogCourseById(entry.courseId);
      if (!c) continue;
      if (
        extraCourse &&
        replaceSameCourse &&
        c.subject === extraCourse.subject &&
        c.courseNumber === extraCourse.courseNumber
      ) {
        continue;
      }
      intervals.push(...getCoursePrimaryIntervals(c));
      if (entry.selectedSectionId) {
        const d = getCourseDetail(c);
        const sec = d.sections.find((s) => s.sectionId === entry.selectedSectionId);
        if (sec) intervals.push(...extractMeetingIntervals(sec.meetings));
      }
    }
    for (const evt of schedule.events) {
      if (evt.hidden) continue;
      const s = timeToMinutes(evt.startTime);
      const e = timeToMinutes(evt.endTime);
      if (s !== null && e !== null && e > s) {
        evt.days.forEach((active, dIdx) => {
          if (active) intervals.push({ dayIndex: dIdx, startMin: s, endMin: e });
        });
      }
    }
  }

  if (extraCourse) {
    intervals.push(...getCoursePrimaryIntervals(extraCourse));
  }

  const busy: boolean[] = [];
  for (let d = 0; d < 5; d++) {
    for (const half of HALF_SLOTS) {
      busy.push(
        intervals.some(
          (iv) => iv.dayIndex === d && iv.startMin < half.end && half.start < iv.endMin
        )
      );
    }
  }
  return busy;
}

export function halfDayLabel(idx: number): string {
  const d = DAYS_SHORT[Math.floor(idx / 2)] ?? "Day";
  const h = HALF_SLOTS[idx % 2]?.label ?? "";
  return `${d} ${h}`;
}

export function computeFreeHalfDays(schedule: UserSchedule | null): string[] {
  const busy = computeHalfDayBusy(schedule);
  return busy
    .map((isBusy, idx) => (isBusy ? null : halfDayLabel(idx)))
    .filter((v): v is string => v !== null);
}

export function computeTradeoffLine(
  schedule: UserSchedule | null,
  candidateCourse: CatalogCourse
): {
  takesHalfDays: string[];
  keptFreeHalfDays: string[];
  costLine: string;
} {
  // Base week without any section of candidateCourse
  const withoutSameBusy = schedule
    ? computeHalfDayBusy(
        {
          ...schedule,
          classes: schedule.classes.filter((e) => {
            const c = getCatalogCourseById(e.courseId);
            return !(
              c &&
              c.subject === candidateCourse.subject &&
              c.courseNumber === candidateCourse.courseNumber
            );
          }),
        },
        null,
        false
      )
    : computeHalfDayBusy(null, null, false);
  const withCandBusy = computeHalfDayBusy(schedule, candidateCourse, true);

  const takesHalfDays: string[] = [];
  const keptFreeHalfDays: string[] = [];

  for (let i = 0; i < 10; i++) {
    if (!withoutSameBusy[i] && withCandBusy[i]) {
      takesHalfDays.push(halfDayLabel(i));
    } else if (!withoutSameBusy[i] && !withCandBusy[i]) {
      keptFreeHalfDays.push(halfDayLabel(i));
    }
  }

  const meetingStr = formatMeetingTime(candidateCourse.meetings[0]);
  // Highlight notable kept-free slot (preferring Fri morning or Thu afternoon when free)
  const preferredFree =
    keptFreeHalfDays.find((l) => l === "Fri morning") ??
    keptFreeHalfDays.find((l) => l === "Thu afternoon") ??
    keptFreeHalfDays[0] ??
    null;

  const costLine = preferredFree
    ? `Keeps ${preferredFree} free · Uses ${meetingStr}`
    : `Uses ${meetingStr}${takesHalfDays.length > 0 ? ` (${takesHalfDays.join(", ")})` : ""}`;

  return { takesHalfDays, keptFreeHalfDays, costLine };
}

export interface AlternativeSectionItem {
  course: CatalogCourse;
  detail: CourseDetailData;
  seats: SeatSummary;
  conflicts: ConflictInfo[];
  hasLockedConflict: boolean;
  isCurrentInSchedule: boolean;
  isEligible: boolean;
  costLine: string;
  takesHalfDays: string[];
  keptFreeHalfDays: string[];
  excludeReason: string | null;
}

/**
 * Finds all sibling sections of `targetCourse` in the same term and partitions them
 * into eligible alternatives vs. excluded (conflict / full) with plain-language explanations.
 */
export function computeAlternativeSections(
  schedule: UserSchedule | null,
  targetCourse: CatalogCourse,
  releasedSeats: Record<string, number> = {}
): {
  siblings: AlternativeSectionItem[];
  eligible: AlternativeSectionItem[];
  excluded: AlternativeSectionItem[];
} {
  const sameCourseOfferings = getSiblingCourses(targetCourse);

  const sisInfo = getSisWindow(`${targetCourse.semester} ${targetCourse.year}`);

  const siblings: AlternativeSectionItem[] = sameCourseOfferings.map((course) => {
    const detail = getCourseDetail(course);
    const seats = getSeatSummary(course, detail, releasedSeats);
    const conflicts = detectScheduleConflicts(schedule, course, null, true);
    const hasLockedConflict = conflicts.some((c) => c.isLocked);
    const isCurrentInSchedule = Boolean(
      schedule?.classes.some((e) => e.courseId === course.id && !e.hidden)
    );
    const { costLine, takesHalfDays, keptFreeHalfDays } = computeTradeoffLine(schedule, course);

    let excludeReason: string | null = null;
    if (conflicts.length > 0) {
      excludeReason = conflicts[0].summary;
    } else if (seats.isFull) {
      excludeReason =
        seats.waitlistedCount > 0
          ? `Full · ${seats.waitlistedCount} ahead on SIS waitlist. Dropped seats release to the waitlist first; your window opens ${sisInfo.opens} (sample).`
          : `Full · 0 seats remaining. Your SIS window opens ${sisInfo.opens} (sample).`;
    }

    const isEligible = conflicts.length === 0 && !seats.isFull;

    return {
      course,
      detail,
      seats,
      conflicts,
      hasLockedConflict,
      isCurrentInSchedule,
      isEligible,
      costLine,
      takesHalfDays,
      keptFreeHalfDays,
      excludeReason,
    };
  });

  const eligible = siblings
    .filter((s) => s.isEligible)
    .sort((a, b) => b.seats.openSeats - a.seats.openSeats);
  const excluded = siblings.filter((s) => !s.isEligible);

  return { siblings, eligible, excluded };
}

export interface ScheduleDiffSummary {
  leftOnlyLabels: string[];
  rightOnlyLabels: string[];
  freesInLeft: string[];
  freesInRight: string[];
  leftFreeHalfDays: string[];
  rightFreeHalfDays: string[];
  leftConflictCount: number;
  rightConflictCount: number;
}

export function computeScheduleDiff(
  left: UserSchedule | null,
  right: UserSchedule | null
): ScheduleDiffSummary {
  const leftBusy = computeHalfDayBusy(left);
  const rightBusy = computeHalfDayBusy(right);

  const freesInLeft: string[] = [];
  const freesInRight: string[] = [];
  for (let i = 0; i < 10; i++) {
    if (!leftBusy[i] && rightBusy[i]) freesInLeft.push(halfDayLabel(i));
    if (leftBusy[i] && !rightBusy[i]) freesInRight.push(halfDayLabel(i));
  }

  const leftIds = new Set((left?.classes ?? []).filter((c) => !c.hidden).map((c) => c.courseId));
  const rightIds = new Set((right?.classes ?? []).filter((c) => !c.hidden).map((c) => c.courseId));

  const formatId = (id: string) => {
    const c = getCatalogCourseById(id);
    return c ? `${c.subject} ${c.courseNumber} #${c.number}` : id;
  };

  const leftOnlyLabels = Array.from(leftIds)
    .filter((id) => !rightIds.has(id))
    .map(formatId);
  const rightOnlyLabels = Array.from(rightIds)
    .filter((id) => !leftIds.has(id))
    .map(formatId);

  const leftFreeHalfDays: string[] = [];
  const rightFreeHalfDays: string[] = [];
  for (let i = 0; i < 10; i++) {
    if (!leftBusy[i]) leftFreeHalfDays.push(halfDayLabel(i));
    if (!rightBusy[i]) rightFreeHalfDays.push(halfDayLabel(i));
  }

  return {
    leftOnlyLabels,
    rightOnlyLabels,
    freesInLeft,
    freesInRight,
    leftFreeHalfDays,
    rightFreeHalfDays,
    leftConflictCount: getScheduleConflictPairs(left).length,
    rightConflictCount: getScheduleConflictPairs(right).length,
  };
}
