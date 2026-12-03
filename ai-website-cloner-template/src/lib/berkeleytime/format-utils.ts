/* Pure formatting, filtering, and URL helpers with ZERO JSON dataset imports. */

import type {
  CatalogCourse,
  CatalogFilterState,
  MeetingSlot,
} from "./types";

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

const LETTERS_ONLY_RE = /^[A-Za-z]+$/;
const LEADING_ZEROS_RE = /^0+/;

export function formatSectionBadge(number: string): string {
  const trimmed = number.trim();
  if (LETTERS_ONLY_RE.test(trimmed)) {
    return `#${trimmed.toUpperCase()}`;
  }
  const digits = number.replace(LEADING_ZEROS_RE, "");
  const padded = digits.length === 1 ? `0${digits}` : digits || number;
  return `#${padded}`;
}

const DAY_LABELS = ["M", "Tu", "W", "Th", "F", "Sa", "Su"] as const;

export function formatDays(days: boolean[] | undefined): string {
  if (!days || days.length === 0) return "";
  let out = "";
  for (let i = 0; i < days.length; i++) {
    if (days[i]) out += DAY_LABELS[i];
  }
  return out;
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

const LOCATION_PREFIX_RE = /^(TXA|TXB|TA|TB|TC|TD|ZX|RA|RB|DY|LIB|MED|MUS|SC)\b/;
const LOCATION_PREFIX_MAP: Record<string, string> = {
  TXA: "Teaching Complex A",
  TXB: "Teaching Complex B",
  TA: "Teaching Building A",
  TB: "Teaching Building B",
  TC: "Teaching Building C",
  TD: "Teaching Building D",
  ZX: "Zhi Xin Building",
  RA: "Research Building A",
  RB: "Research Building B",
  DY: "Daoyuan Building",
  LIB: "University Library",
  MED: "School of Medicine Building",
  MUS: "Conservatory of Music",
  SC: "Sports Complex",
};

export function formatLocationName(raw: string | null | undefined): string {
  if (!raw) return "No Data";
  return raw.replace(LOCATION_PREFIX_RE, (code) => LOCATION_PREFIX_MAP[code] ?? code);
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

const COMPONENT_LABEL_MAP: Record<string, string> = {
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

export function formatComponentLabel(code: string): string {
  return COMPONENT_LABEL_MAP[code.toUpperCase()] || code;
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

export function toMinutes(t: string | null | undefined): number | null {
  if (!t) return null;
  const colonIdx = t.indexOf(":");
  if (colonIdx === -1) {
    const h = parseInt(t, 10);
    return Number.isNaN(h) ? null : h * 60;
  }
  const h = parseInt(t.slice(0, colonIdx), 10);
  if (Number.isNaN(h)) return null;
  const rest = t.slice(colonIdx + 1);
  const m = parseInt(rest, 10);
  return h * 60 + (Number.isNaN(m) ? 0 : m);
}

interface SearchMeta {
  code: string;
  compactCode: string;
  title: string;
  meetings: ReadonlyArray<{ days: boolean[]; start: number | null; end: number | null }>;
}

const searchMetaCache = new WeakMap<CatalogCourse, SearchMeta>();

function getSearchMeta(c: CatalogCourse): SearchMeta {
  let meta = searchMetaCache.get(c);
  if (!meta) {
    const subj = c.subject.toLowerCase();
    const num = c.courseNumber.toLowerCase();
    meta = {
      code: `${subj} ${num}`,
      compactCode: `${subj}${num}`,
      title: c.title.toLowerCase(),
      meetings: c.meetings.map((m) => ({
        days: m.days,
        start: toMinutes(m.startTime),
        end: toMinutes(m.endTime),
      })),
    };
    searchMetaCache.set(c, meta);
  }
  return meta;
}

const WHITESPACE_RE = /\s+/;

export function filterAndSortCourses(
  courses: CatalogCourse[],
  filters: CatalogFilterState,
  preFilteredByTerm?: CatalogCourse[]
): CatalogCourse[] {
  let pool: CatalogCourse[];
  if (preFilteredByTerm) {
    pool = preFilteredByTerm;
  } else {
    const [semName, yearStr] = filters.semester.split(" ");
    const targetYear = parseInt(yearStr, 10);
    const exactTerm = courses.filter(
      (c) => c.semester === semName && c.year === targetYear
    );
    pool =
      exactTerm.length > 0
        ? exactTerm
        : courses.filter((c) => c.semester === "Fall" && c.year === 2026);
  }

  const query = filters.search.trim().toLowerCase();
  const words = query ? query.split(WHITESPACE_RE).filter(Boolean) : null;
  const minStart = toMinutes(filters.startTime);
  const maxEnd = toMinutes(filters.endTime);
  const reqs = filters.requirements;
  const levels = filters.levels;
  const days = filters.days;
  const hasReqs = reqs.length > 0;
  const hasLevels = levels.length > 0;
  const hasDays = days.length > 0;
  const hasTime = minStart !== null || maxEnd !== null;

  const filtered: CatalogCourse[] = [];
  for (let i = 0; i < pool.length; i++) {
    const c = pool[i];

    if (filters.department && c.subject !== filters.department) {
      continue;
    }

    if (filters.unitsMin > 0 && c.unitsMax < filters.unitsMin) {
      continue;
    }
    if (filters.unitsMax < 5 && c.unitsMin > filters.unitsMax) {
      continue;
    }

    if (hasLevels && !levels.includes(c.level)) {
      continue;
    }

    if (hasReqs) {
      let hasAll = true;
      for (let r = 0; r < reqs.length; r++) {
        if (!c.requirements.includes(reqs[r])) {
          hasAll = false;
          break;
        }
      }
      if (!hasAll) continue;
    }

    if (words) {
      const meta = getSearchMeta(c);
      let matched = true;
      for (let w = 0; w < words.length; w++) {
        const word = words[w];
        if (
          !meta.code.includes(word) &&
          !meta.compactCode.includes(word) &&
          !meta.title.includes(word)
        ) {
          matched = false;
          break;
        }
      }
      if (!matched) continue;
    }

    if (hasDays) {
      let hasMatchingMeeting = false;
      for (let m = 0; m < c.meetings.length; m++) {
        const mdays = c.meetings[m].days;
        for (let d = 0; d < days.length; d++) {
          if (mdays[days[d]]) {
            hasMatchingMeeting = true;
            break;
          }
        }
        if (hasMatchingMeeting) break;
      }
      if (!hasMatchingMeeting) continue;
    }

    if (hasTime) {
      const meta = getSearchMeta(c);
      let hasTimeMatch = false;
      for (let m = 0; m < meta.meetings.length; m++) {
        const mm = meta.meetings[m];
        if (mm.start === null || mm.end === null) continue;
        if (minStart !== null && mm.start < minStart) continue;
        if (maxEnd !== null && mm.end > maxEnd) continue;
        hasTimeMatch = true;
        break;
      }
      if (!hasTimeMatch) continue;
    }

    filtered.push(c);
  }

  const dir = filters.sortOrder === "asc" ? 1 : -1;
  filtered.sort((a, b) => {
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
  return filtered;
}

export function buildCourseUrl(course: {
  year: number;
  semester: string;
  subject: string;
  courseNumber: string;
  number: string;
  sessionId: string;
}): string {
  return `/catalog/${course.year}/${course.semester}/${encodeURIComponent(course.subject)}/${encodeURIComponent(course.courseNumber)}/${encodeURIComponent(course.number)}/${encodeURIComponent(course.sessionId)}`;
}

export function buildGradesUrlForCourse(subject: string, courseNumber: string): string {
  return `/grades?input=${encodeURIComponent(`${subject} ${courseNumber}`)}`;
}

export function buildEnrollmentUrlForCourse(
  subject: string,
  courseNumber: string,
  semester?: string,
  year?: number
): string {
  if (semester && year) {
    return `/enrollment?input=${encodeURIComponent(
      `${subject};${courseNumber};T;${year}:${semester}:1;001`
    )}`;
  }
  return `/enrollment?input=${encodeURIComponent(`${subject} ${courseNumber}`)}`;
}
