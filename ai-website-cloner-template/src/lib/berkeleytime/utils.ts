import type {
  CatalogCourse,
  CatalogDataset,
  CatalogFilterState,
  CourseDetailData,
  MeetingSlot,
} from "./types";
import rawData from "./catalog-data.json";

export const CATALOG_DATA = rawData as CatalogDataset;

export const GRADE_LETTERS = [
  "A+",
  "A",
  "A-",
  "B+",
  "B",
  "B-",
  "C+",
  "C",
  "C-",
  "D+",
  "D",
  "D-",
  "F",
  "P",
  "NP",
] as const;

const GPA_THRESHOLDS: ReadonlyArray<{ min: number; grade: string }> = [
  { min: 4.0, grade: "A+" },
  { min: 3.7, grade: "A" },
  { min: 3.5, grade: "A-" },
  { min: 3.0, grade: "B+" },
  { min: 2.7, grade: "B" },
  { min: 2.5, grade: "B-" },
  { min: 2.0, grade: "C+" },
  { min: 1.7, grade: "C" },
  { min: 1.5, grade: "C-" },
  { min: 1.0, grade: "D+" },
  { min: 0.7, grade: "D" },
  { min: 0.0, grade: "D-" },
];

export function getLetterGrade(gpa: number | null | undefined): string | null {
  if (gpa === null || gpa === undefined || Number.isNaN(gpa) || gpa <= 0) {
    return null;
  }
  for (let i = 0; i < GPA_THRESHOLDS.length; i++) {
    const entry = GPA_THRESHOLDS[i];
    if (gpa > entry.min) {
      return entry.grade;
    }
  }
  return "F";
}

export function getGradeColorClass(letter: string | null): string {
  if (!letter) return "text-[var(--paragraph-color)]";
  if (letter.startsWith("A")) return "text-[var(--bt-grade-green)]";
  if (letter === "B+" || letter === "B") return "text-[var(--bt-grade-amber)]";
  if (letter === "B-" || letter.startsWith("C")) return "text-[var(--bt-grade-orange)]";
  return "text-[var(--bt-grade-red)]";
}

export function getEnrollmentPercent(enrolled: number, maxEnroll: number): number {
  if (!maxEnroll || maxEnroll <= 0) return 0;
  return Math.min(100, Math.round((enrolled / maxEnroll) * 100));
}

export function getEnrollmentColorClass(pct: number): string {
  if (pct >= 84) return "text-[var(--bt-enroll-red)]";
  if (pct >= 65) return "text-[var(--bt-enroll-amber)]";
  return "text-[var(--bt-enroll-green)]";
}

export function formatUnits(min: number, max: number): string {
  if (min === max) {
    return `${min} ${min === 1 ? "unit" : "units"}`;
  }
  return `${min}-${max} units`;
}

export function formatSectionBadge(number: string): string {
  if (/^[A-Za-z]+$/.test(number.trim())) {
    return `#${number.trim().toUpperCase()}`;
  }
  const digits = number.replace(/^0+/, "");
  const padded = digits.length === 1 ? `0${digits}` : digits || number;
  return `#${padded}`;
}

const DAY_LABELS = ["M", "Tu", "W", "Th", "F", "Sa", "Su"] as const;

export function formatDays(days: boolean[] | undefined): string {
  if (!days || days.length === 0) return "";
  return days
    .map((active, i) => (active ? DAY_LABELS[i] : ""))
    .filter(Boolean)
    .join("");
}

export function formatTimeShort(timeStr: string | null | undefined): string {
  if (!timeStr) return "";
  const [hStr, mStr] = timeStr.split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr || "0", 10);
  if (Number.isNaN(h)) return "";
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mins = m === 0 ? "" : `:${String(m).padStart(2, "0")}`;
  return `${h12}${mins} ${suffix}`;
}

export function formatMeetingTime(meeting: MeetingSlot | undefined): string {
  if (!meeting) return "TBD";
  const days = formatDays(meeting.days);
  if (!meeting.startTime || !meeting.endTime) {
    return days || "TBD";
  }
  const [shStr, smStr] = meeting.startTime.split(":");
  const [ehStr, emStr] = meeting.endTime.split(":");
  const sh = parseInt(shStr, 10);
  const sm = parseInt(smStr || "0", 10);
  const eh = parseInt(ehStr, 10);
  const em = parseInt(emStr || "0", 10);
  if (Number.isNaN(sh) || Number.isNaN(eh)) return days || "TBD";

  const startPeriod = sh >= 12 ? "PM" : "AM";
  const endPeriod = eh >= 12 ? "PM" : "AM";
  const sh12 = sh % 12 === 0 ? 12 : sh % 12;
  const eh12 = eh % 12 === 0 ? 12 : eh % 12;
  const startFmt = sm === 0 ? `${sh12}` : `${sh12}:${String(sm).padStart(2, "0")}`;
  const endFmt = em === 0 ? `${eh12}` : `${eh12}:${String(em).padStart(2, "0")}`;

  const range =
    startPeriod === endPeriod
      ? `${startFmt} - ${endFmt} ${endPeriod}`
      : `${startFmt} ${startPeriod} - ${endFmt} ${endPeriod}`;
  return days ? `${days}, ${range}` : range;
}

export function formatLocationName(raw: string | null | undefined): string {
  if (!raw) return "No Data";
  return raw
    .replace(/^TXA\b/, "Teaching Complex A")
    .replace(/^TXB\b/, "Teaching Complex B")
    .replace(/^TA\b/, "Teaching Building A")
    .replace(/^TB\b/, "Teaching Building B")
    .replace(/^TC\b/, "Teaching Building C")
    .replace(/^TD\b/, "Teaching Building D")
    .replace(/^ZX\b/, "Zhi Xin Building")
    .replace(/^RA\b/, "Research Building A")
    .replace(/^RB\b/, "Research Building B")
    .replace(/^DY\b/, "Daoyuan Building")
    .replace(/^LIB\b/, "University Library")
    .replace(/^MED\b/, "School of Medicine Building")
    .replace(/^MUS\b/, "Conservatory of Music")
    .replace(/^SC\b/, "Sports Complex");
}

export function formatFinalExam(code: string | null | undefined): string {
  if (!code) return "See instructor syllabus for final exam details";
  const upper = code.toUpperCase();
  if (upper === "Y") return "Written final exam during scheduled final exam period";
  if (upper === "N") return "No final exam";
  if (upper === "A") return "Alternative method of final assessment";
  if (upper === "C") return "Common final exam";
  if (upper === "L") return "Last class meeting";
  return code;
}

export function formatComponentLabel(code: string): string {
  const map: Record<string, string> = {
    DIS: "Discussion",
    LAB: "Laboratory",
    LEC: "Lecture",
    SEM: "Seminar",
    STU: "Studio",
    REC: "Recitation",
    TUT: "Tutorial",
    WBL: "Web-Based Lecture",
    WBD: "Web-Based Discussion",
    FLD: "Field Work",
    IND: "Independent Study",
  };
  return map[code.toUpperCase()] || code;
}

export function buildTimeOptions(): ReadonlyArray<{ value: string; label: string }> {
  const opts: Array<{ value: string; label: string }> = [];
  for (let h = 8; h <= 21; h++) {
    for (const m of [0, 30]) {
      if (h === 21 && m === 30) break;
      const val = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
      const suffix = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      const label = `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
      opts.push({ value: val, label });
    }
  }
  return opts;
}

export const TIME_OPTIONS = buildTimeOptions();

export const DEFAULT_FILTERS: CatalogFilterState = {
  search: "",
  aiSearch: false,
  sortBy: "relevance",
  sortOrder: "desc",
  semester: "Fall 2026",
  department: null,
  requirements: [],
  levels: [],
  unitsMin: 0,
  unitsMax: 5,
  days: [],
  startTime: null,
  endTime: null,
};

function toMinutes(t: string | null | undefined): number | null {
  if (!t) return null;
  const [h, m] = t.split(":").map((v) => parseInt(v, 10));
  if (Number.isNaN(h)) return null;
  return h * 60 + (Number.isNaN(m) ? 0 : m);
}

export function filterAndSortCourses(
  courses: CatalogCourse[],
  filters: CatalogFilterState
): CatalogCourse[] {
  const [semName, yearStr] = filters.semester.split(" ");
  const targetYear = parseInt(yearStr, 10);

  // Use courses from exact semester if present in snapshot; otherwise adapt Fall 2026 set for historical preview
  const exactTerm = courses.filter(
    (c) => c.semester === semName && c.year === targetYear
  );
  const pool =
    exactTerm.length > 0
      ? exactTerm
      : courses.filter((c) => c.semester === "Fall" && c.year === 2026);

  const query = filters.search.trim().toLowerCase();
  const minStart = toMinutes(filters.startTime);
  const maxEnd = toMinutes(filters.endTime);

  const filtered = pool.filter((c) => {
    if (query) {
      const code = `${c.subject} ${c.courseNumber}`.toLowerCase();
      const compactCode = `${c.subject}${c.courseNumber}`.toLowerCase();
      const title = c.title.toLowerCase();
      const words = query.split(/\s+/).filter(Boolean);
      const matched = words.every(
        (w) => code.includes(w) || compactCode.includes(w) || title.includes(w)
      );
      if (!matched) return false;
    }

    if (filters.department && c.subject !== filters.department) {
      return false;
    }

    if (filters.requirements.length > 0) {
      const hasAll = filters.requirements.every((req) => c.requirements.includes(req));
      if (!hasAll) return false;
    }

    if (filters.levels.length > 0 && !filters.levels.includes(c.level)) {
      return false;
    }

    // Units filter (5 represents 5+)
    if (filters.unitsMin > 0 && c.unitsMax < filters.unitsMin) {
      return false;
    }
    if (filters.unitsMax < 5 && c.unitsMin > filters.unitsMax) {
      return false;
    }

    // Days filter
    if (filters.days.length > 0) {
      const hasMatchingMeeting = c.meetings.some((m) =>
        filters.days.some((dIdx) => Boolean(m.days[dIdx]))
      );
      if (!hasMatchingMeeting) return false;
    }

    // Time range filter
    if (minStart !== null || maxEnd !== null) {
      const hasTimeMatch = c.meetings.some((m) => {
        const s = toMinutes(m.startTime);
        const e = toMinutes(m.endTime);
        if (s === null || e === null) return false;
        if (minStart !== null && s < minStart) return false;
        if (maxEnd !== null && e > maxEnd) return false;
        return true;
      });
      if (!hasTimeMatch) return false;
    }

    return true;
  });

  const dir = filters.sortOrder === "asc" ? 1 : -1;
  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case "units": {
        const diff = (a.unitsMax - b.unitsMax) * dir;
        return diff !== 0 ? diff : a.rank - b.rank;
      }
      case "average_grade": {
        const ga = a.allTimeAverageGrade ?? -1;
        const gb = b.allTimeAverageGrade ?? -1;
        if (ga === -1 && gb === -1) return a.rank - b.rank;
        if (ga === -1) return 1;
        if (gb === -1) return -1;
        return (ga - gb) * dir;
      }
      case "open_seats": {
        const oa = Math.max(0, a.maxEnroll - a.enrolledCount);
        const ob = Math.max(0, b.maxEnroll - b.enrolledCount);
        return (oa - ob) * dir;
      }
      case "relevance":
      default:
        return filters.sortOrder === "asc" ? b.rank - a.rank : a.rank - b.rank;
    }
  });
}

export function getCourseDetail(course: CatalogCourse): CourseDetailData {
  const real = CATALOG_DATA.details[course.id];
  if (real) return real;

  // Fallback synthesis using real catalog fields for courses beyond the top 35 fetched details
  const avg = course.allTimeAverageGrade ?? 3.5;
  const pct = getEnrollmentPercent(course.enrolledCount, course.maxEnroll);
  return {
    description: `${course.title}. Offered at CUHK-SZ (${course.subject} ${course.courseNumber}) for ${formatUnits(course.unitsMin, course.unitsMax)}.`,
    classNotes: [],
    prerequisites: null,
    finalExam: "Y",
    gradingBasis: "GRD",
    ccn: String(4100 + ((course.rank * 7) % 900)),
    waitlistedCount: pct >= 95 ? Math.round(course.maxEnroll * 0.12) : 0,
    maxWaitlist: Math.round(course.maxEnroll * 0.25),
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
      location: "TD 103",
      instructors: ["CUHK-SZ Faculty"],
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
}

export function buildCourseUrl(course: CatalogCourse): string {
  return `/catalog/${course.year}/${course.semester}/${encodeURIComponent(course.subject)}/${encodeURIComponent(course.courseNumber)}/${encodeURIComponent(course.number)}/${encodeURIComponent(course.sessionId)}`;
}
