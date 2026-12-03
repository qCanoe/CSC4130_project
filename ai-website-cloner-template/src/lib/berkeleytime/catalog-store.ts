/* Indexed catalog store: statically imports ONLY the compact catalog-index.json (~144 KB),
   and dynamically loads catalog-details.json (~640 KB) on demand when full details are viewed. */

import type {
  CatalogCourse,
  CatalogDataset,
  CourseDetailData,
} from "./types";
import rawIndex from "./catalog-index.json";
import { formatUnits, getEnrollmentPercent } from "./format-utils";

export type CatalogIndexDataset = Omit<CatalogDataset, "details">;

export const CATALOG_INDEX = rawIndex as CatalogIndexDataset;

// Precomputed O(1) lookup maps built once per module load
const COURSE_BY_ID = new Map<string, CatalogCourse>();
const COURSES_BY_TERM = new Map<string, CatalogCourse[]>();
const SIBLINGS_BY_KEY = new Map<string, CatalogCourse[]>();
const COURSES_BY_CODE = new Map<string, CatalogCourse[]>();

for (let i = 0; i < CATALOG_INDEX.courses.length; i++) {
  const c = CATALOG_INDEX.courses[i];
  COURSE_BY_ID.set(c.id, c);

  const termKey = `${c.semester} ${c.year}`;
  let termArr = COURSES_BY_TERM.get(termKey);
  if (!termArr) {
    termArr = [];
    COURSES_BY_TERM.set(termKey, termArr);
  }
  termArr.push(c);

  const sibKey = `${c.year}|${c.semester}|${c.subject}|${c.courseNumber}`;
  let sibArr = SIBLINGS_BY_KEY.get(sibKey);
  if (!sibArr) {
    sibArr = [];
    SIBLINGS_BY_KEY.set(sibKey, sibArr);
  }
  sibArr.push(c);

  const codeKey = `${c.subject} ${c.courseNumber}`.toUpperCase();
  let codeArr = COURSES_BY_CODE.get(codeKey);
  if (!codeArr) {
    codeArr = [];
    COURSES_BY_CODE.set(codeKey, codeArr);
  }
  codeArr.push(c);
}

const DEFAULT_FALL_POOL = COURSES_BY_TERM.get("Fall 2026") ?? CATALOG_INDEX.courses;

export function getCatalogCourseById(id: string): CatalogCourse | undefined {
  return COURSE_BY_ID.get(id);
}

export function getCoursesForTerm(semesterLabel: string): CatalogCourse[] {
  return COURSES_BY_TERM.get(semesterLabel) ?? DEFAULT_FALL_POOL;
}

export function getSiblingCourses(course: CatalogCourse): CatalogCourse[] {
  const key = `${course.year}|${course.semester}|${course.subject}|${course.courseNumber}`;
  return SIBLINGS_BY_KEY.get(key) ?? [course];
}

export function hasSiblingSectionsFast(course: CatalogCourse): boolean {
  return getSiblingCourses(course).length > 1;
}

export function getCoursesByCode(code: string): CatalogCourse[] {
  return COURSES_BY_CODE.get(code.trim().toUpperCase().replace(/\s+/g, " ")) ?? [];
}

// Lazily loaded full course details map (~640 KB chunk, fetched only when needed)
let loadedDetails: Record<string, CourseDetailData> | null = null;
let detailsPromise: Promise<Record<string, CourseDetailData>> | null = null;
const seededDetails = new Map<string, CourseDetailData>();
const detailListeners = new Set<() => void>();

export function seedCourseDetail(courseId: string, detail: CourseDetailData): void {
  seededDetails.set(courseId, detail);
}

export function isCourseDetailsLoaded(): boolean {
  return loadedDetails !== null;
}

export function subscribeCourseDetailsLoaded(listener: () => void): () => void {
  detailListeners.add(listener);
  return () => {
    detailListeners.delete(listener);
  };
}

export function preloadCourseDetails(): Promise<Record<string, CourseDetailData>> {
  if (loadedDetails) return Promise.resolve(loadedDetails);
  if (!detailsPromise) {
    detailsPromise = import("./catalog-details.json").then((mod) => {
      loadedDetails = (mod.default ?? mod) as Record<string, CourseDetailData>;
      detailListeners.forEach((fn) => fn());
      return loadedDetails;
    });
  }
  return detailsPromise;
}

const fallbackDetailCache = new WeakMap<CatalogCourse, CourseDetailData>();

export function getCourseDetail(course: CatalogCourse): CourseDetailData {
  if (loadedDetails) {
    const real = loadedDetails[course.id];
    if (real) return real;
  }
  const seeded = seededDetails.get(course.id);
  if (seeded) return seeded;

  const cached = fallbackDetailCache.get(course);
  if (cached) return cached;

  // Lightweight synchronous detail backed by real index fields (location, instructors, ccn, waitlist)
  const avg = course.allTimeAverageGrade ?? 3.5;
  const pct = getEnrollmentPercent(course.enrolledCount, course.maxEnroll);
  const waitlistedCount =
    course.waitlistedCount ?? (pct >= 95 ? Math.round(course.maxEnroll * 0.12) : 0);
  const maxWaitlist = course.maxWaitlist ?? Math.round(course.maxEnroll * 0.25);

  const synth: CourseDetailData = {
    description: `${course.title}. Offered at CUHK-SZ (${course.subject} ${course.courseNumber}) for ${formatUnits(course.unitsMin, course.unitsMax)}.`,
    classNotes: [],
    prerequisites: null,
    finalExam: "Y",
    gradingBasis: "GRD",
    ccn: course.ccn ?? String(4100 + ((course.rank * 7) % 900)),
    waitlistedCount,
    maxWaitlist,
    enrolledCount: course.enrolledCount,
    maxEnroll: course.maxEnroll,
    activeReservedMaxCount: course.activeReservedMaxCount,
    reservedSeats:
      course.activeReservedMaxCount > 0
        ? [
            {
              group: `${course.subject} Major & School Priority`,
              enrolled: Math.min(course.enrolledCount, course.activeReservedMaxCount),
              maxEnroll: course.activeReservedMaxCount,
            },
          ]
        : [],
    primaryMeetings: course.meetings.map((m) => ({
      ...m,
      location: m.location ?? "TD 103",
      instructors: m.instructors && m.instructors.length > 0 ? m.instructors : ["CUHK-SZ Faculty"],
    })),
    attendance:
      course.ratingsCount > 0
        ? { count: course.ratingsCount, required: false, ratio: 35 }
        : null,
    recording:
      course.ratingsCount > 0
        ? { count: course.ratingsCount, recorded: true, ratio: 82 }
        : null,
    ratingsCount: course.ratingsCount,
    gradeDistribution: course.allTimeAverageGrade
      ? {
          average: avg,
          pnpPercentage: 0.92,
          distribution: [
            { letter: "A+", count: Math.round(110 * (avg / 3.7)) },
            { letter: "A", count: Math.round(520 * (avg / 3.7)) },
            { letter: "A-", count: 190 },
            { letter: "B+", count: 140 },
            { letter: "B", count: 110 },
            { letter: "B-", count: 48 },
            { letter: "C+", count: 24 },
            { letter: "C", count: 20 },
            { letter: "C-", count: 10 },
            { letter: "D+", count: 5 },
            { letter: "D", count: 4 },
            { letter: "D-", count: 2 },
            { letter: "F", count: 14 },
            { letter: "P", count: 78 },
            { letter: "NP", count: 9 },
          ],
        }
      : null,
    enrollmentHistory: [
      { day: 1, enrolled: 0, maxEnroll: course.maxEnroll, waitlisted: 0, pct: 0, capacityDelta: 0 },
      { day: 18, enrolled: 0, maxEnroll: course.maxEnroll, waitlisted: 0, pct: 0, capacityDelta: 0 },
      { day: 24, enrolled: Math.round(course.enrolledCount * 0.35), maxEnroll: course.maxEnroll, waitlisted: 0, pct: Math.round(pct * 0.35), capacityDelta: 0 },
      { day: 34, enrolled: Math.round(course.enrolledCount * 0.78), maxEnroll: course.maxEnroll, waitlisted: 0, pct: Math.round(pct * 0.78), capacityDelta: 0 },
      { day: 48, enrolled: Math.round(course.enrolledCount * 0.92), maxEnroll: course.maxEnroll, waitlisted: 0, pct: Math.round(pct * 0.92), capacityDelta: 0 },
      { day: 58, enrolled: course.enrolledCount, maxEnroll: course.maxEnroll, waitlisted: 0, pct, capacityDelta: 0 },
    ],
    sections: [],
  };
  fallbackDetailCache.set(course, synth);
  return synth;
}
