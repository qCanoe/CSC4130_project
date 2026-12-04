import type {
  CatalogCourse,
  CatalogFilterState,
  CourseDetailData,
  SortByOption,
} from "./types";
import { formatMeetingTime, getEnrollmentPercent } from "./format-utils";

export type AiSearchErrorCode =
  | "OPENROUTER_NOT_CONFIGURED"
  | "INVALID_REQUEST"
  | "OPENROUTER_AUTH_ERROR"
  | "OPENROUTER_RATE_LIMITED"
  | "OPENROUTER_INSUFFICIENT_CREDITS"
  | "OPENROUTER_UPSTREAM_ERROR"
  | "OPENROUTER_TIMEOUT"
  | "INVALID_AI_RESPONSE";

export interface AiSuggestedFilters {
  department?: string | null;
  requirements?: string[];
  levels?: string[];
  unitsMin?: number;
  unitsMax?: number;
  days?: number[];
  startTime?: string | null;
  endTime?: string | null;
  sortBy?: SortByOption;
}

export interface AiSearchMatch {
  courseId: string;
  score: number;
  reason: string;
  tags: string[];
}

export interface AiSearchRequest {
  query: string;
  semester: string;
  currentFilters?: Partial<
    Pick<
      CatalogFilterState,
      | "department"
      | "requirements"
      | "levels"
      | "unitsMin"
      | "unitsMax"
      | "days"
      | "startTime"
      | "endTime"
    >
  >;
  lockedCourseCodes?: string[];
}

export interface AiSearchResponse {
  query: string;
  semester: string;
  summary: string;
  results: AiSearchMatch[];
  suggestedFilters: AiSuggestedFilters | null;
  model: string;
  totalCandidates: number;
}

export interface AiSearchErrorResponse {
  error: AiSearchErrorCode;
  message: string;
}

export const AI_SEARCH_SAMPLE_PROMPTS: ReadonlyArray<{
  label: string;
  query: string;
}> = [
  {
    label: "High-GPA GEB, open seats",
    query: "High GPA GEB courses with open seats and no 8 AM classes",
  },
  {
    label: "Afternoon CS / AI electives",
    query: "Machine learning, AI, or systems courses in the afternoon",
  },
];

const VALID_SORT_BY = new Set<SortByOption>([
  "relevance",
  "units",
  "average_grade",
  "open_seats",
]);

/**
 * Extracts a JSON object from an LLM text response, tolerating markdown code fences
 * or leading/trailing prose.
 */
export function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Empty response from model");
  }

  // Direct parse first
  try {
    return JSON.parse(trimmed);
  } catch {
    // Continue to fence / brace extraction
  }

  // Strip ```json ... ``` fences if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
      // Continue to brace slice
    }
  }

  // Fallback: slice outermost { ... }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
  }

  throw new Error("Could not parse JSON object from model response");
}

export interface FilterValidationSets {
  departments: Set<string>;
  requirements: Set<string>;
  levels: Set<string>;
  timeValues: Set<string>;
}

/**
 * Validates and normalizes AI-suggested filters against real catalog options.
 */
export function sanitizeSuggestedFilters(
  raw: unknown,
  valid: FilterValidationSets
): AiSuggestedFilters | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const out: AiSuggestedFilters = {};
  let hasAny = false;

  if (typeof obj.department === "string") {
    const code = obj.department.trim().toUpperCase();
    if (valid.departments.has(code)) {
      out.department = code;
      hasAny = true;
    }
  }

  if (Array.isArray(obj.requirements)) {
    const reqs = Array.from(
      new Set(
        obj.requirements
          .filter((r): r is string => typeof r === "string")
          .map((r) => r.trim())
          .filter((r) => valid.requirements.has(r))
      )
    );
    if (reqs.length > 0) {
      out.requirements = reqs;
      hasAny = true;
    }
  }

  if (Array.isArray(obj.levels)) {
    const lvls = Array.from(
      new Set(
        obj.levels
          .filter((l): l is string => typeof l === "string")
          .map((l) => l.trim())
          .filter((l) => valid.levels.has(l))
      )
    );
    if (lvls.length > 0) {
      out.levels = lvls;
      hasAny = true;
    }
  }

  if (typeof obj.unitsMin === "number" && Number.isFinite(obj.unitsMin)) {
    const clamped = Math.max(0, Math.min(5, Math.round(obj.unitsMin)));
    if (clamped > 0) {
      out.unitsMin = clamped;
      hasAny = true;
    }
  }

  if (typeof obj.unitsMax === "number" && Number.isFinite(obj.unitsMax)) {
    const clamped = Math.max(0, Math.min(5, Math.round(obj.unitsMax)));
    if (clamped < 5) {
      out.unitsMax = clamped;
      hasAny = true;
    }
  }

  if (
    out.unitsMin !== undefined &&
    out.unitsMax !== undefined &&
    out.unitsMin > out.unitsMax
  ) {
    delete out.unitsMin;
    delete out.unitsMax;
  }

  if (Array.isArray(obj.days)) {
    const days = Array.from(
      new Set(
        obj.days
          .filter((d): d is number => typeof d === "number" && Number.isInteger(d))
          .filter((d) => d >= 0 && d <= 6)
      )
    ).sort((a, b) => a - b);
    if (days.length > 0 && days.length < 7) {
      out.days = days;
      hasAny = true;
    }
  }

  if (typeof obj.startTime === "string" && valid.timeValues.has(obj.startTime)) {
    out.startTime = obj.startTime;
    hasAny = true;
  }

  if (typeof obj.endTime === "string" && valid.timeValues.has(obj.endTime)) {
    out.endTime = obj.endTime;
    hasAny = true;
  }

  if (
    typeof obj.sortBy === "string" &&
    VALID_SORT_BY.has(obj.sortBy as SortByOption) &&
    obj.sortBy !== "relevance"
  ) {
    out.sortBy = obj.sortBy as SortByOption;
    hasAny = true;
  }

  return hasAny ? out : null;
}

/**
 * Validates, deduplicates, and sorts AI-ranked course matches against real course IDs.
 */
export function sanitizeAiMatches(
  raw: unknown,
  validCourseIds: Set<string>,
  maxResults = 25
): AiSearchMatch[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const matches: AiSearchMatch[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;
    const courseId = typeof obj.courseId === "string" ? obj.courseId.trim() : "";
    if (!courseId || !validCourseIds.has(courseId) || seen.has(courseId)) continue;

    seen.add(courseId);

    const rawScore =
      typeof obj.score === "number" && Number.isFinite(obj.score) ? obj.score : 75;
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    const reason =
      typeof obj.reason === "string" && obj.reason.trim().length > 0
        ? obj.reason.trim().slice(0, 180)
        : "Matches your search criteria.";

    const tags = Array.isArray(obj.tags)
      ? obj.tags
          .filter((t): t is string => typeof t === "string")
          .map((t) => t.trim().slice(0, 28))
          .filter(Boolean)
          .slice(0, 3)
      : [];

    matches.push({ courseId, score, reason, tags });
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, maxResults);
}

/**
 * Builds a compact single-line representation of a course for LLM context.
 */
export function formatCourseDigestLine(
  course: CatalogCourse,
  detail?: CourseDetailData
): string {
  const code = `${course.subject} ${course.courseNumber} #${course.number}`;
  const units =
    course.unitsMin === course.unitsMax
      ? `${course.unitsMin}u`
      : `${course.unitsMin}-${course.unitsMax}u`;
  const gpa =
    course.allTimeAverageGrade !== null
      ? `GPA:${course.allTimeAverageGrade.toFixed(2)}`
      : "GPA:N/A";
  const openSeats = Math.max(0, course.maxEnroll - course.enrolledCount);
  const pct = getEnrollmentPercent(course.enrolledCount, course.maxEnroll);
  const seats = `Seats:${openSeats}/${course.maxEnroll}(${pct}%)`;
  const timeStr =
    course.meetings.length > 0
      ? course.meetings.map((m) => formatMeetingTime(m)).join("; ")
      : "TBD";
  const reqs = course.requirements.length > 0 ? course.requirements.join(",") : "None";
  const exam = detail?.finalExam ? `Exam:${detail.finalExam}` : "";
  const rec = detail?.recording ? (detail.recording.recorded ? "Rec:Y" : "Rec:N") : "";
  const rawDesc = detail?.description?.replace(/\s+/g, " ").trim() ?? "";
  const shortDesc = rawDesc.length > 110 ? `${rawDesc.slice(0, 107)}...` : rawDesc;

  return [
    course.id,
    code,
    course.title,
    units,
    course.level,
    reqs,
    gpa,
    seats,
    timeStr,
    exam,
    rec,
    shortDesc,
  ]
    .filter(Boolean)
    .join(" | ");
}

export function hasSuggestedFilterChanges(
  suggested: AiSuggestedFilters | null
): boolean {
  if (!suggested) return false;
  return Boolean(
    suggested.department ||
      (suggested.requirements && suggested.requirements.length > 0) ||
      (suggested.levels && suggested.levels.length > 0) ||
      suggested.unitsMin !== undefined ||
      suggested.unitsMax !== undefined ||
      (suggested.days && suggested.days.length > 0) ||
      suggested.startTime ||
      suggested.endTime ||
      suggested.sortBy
  );
}
