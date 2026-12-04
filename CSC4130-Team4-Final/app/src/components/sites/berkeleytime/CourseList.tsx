"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CatalogCourse } from "@/lib/berkeleytime/types";
import {
  getActiveSchedule,
  loadSchedules,
  subscribeScheduleSync,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import {
  findLockedConflictCodeFast,
  getScheduleLockedIntervals,
} from "@/lib/berkeleytime/plan-logic";
import {
  formatSectionBadge,
  formatUnits,
  getEnrollmentColorClass,
  getEnrollmentPercent,
  getGradeColorClass,
  getLetterGrade,
} from "@/lib/berkeleytime/format-utils";
import { preloadCourseDetails } from "@/lib/berkeleytime/catalog-store";
import {
  AI_SEARCH_SAMPLE_PROMPTS,
  hasSuggestedFilterChanges,
  type AiSearchErrorResponse,
  type AiSearchMatch,
  type AiSearchResponse,
} from "@/lib/berkeleytime/ai-search";
import {
  ArrowRightIcon,
  CloseIcon,
  FilterIcon,
  InfoCircleIcon,
  LockIcon,
  SearchIcon,
  SparksIcon,
  StarIcon,
} from "./icons";
import { HoverTooltip } from "./HoverTooltip";

const INITIAL_BATCH_SIZE = 28;
const BATCH_INCREMENT = 32;

interface CourseListCardProps {
  course: CatalogCourse;
  index: number;
  isSelected: boolean;
  lockedConflictCode: string | null;
  aiMatch?: AiSearchMatch;
  onSelect: (course: CatalogCourse) => void;
  onArrowNav: (index: number, direction: 1 | -1, el: HTMLElement) => void;
}

const CourseListCard = memo(function CourseListCard({
  course,
  index,
  isSelected,
  lockedConflictCode,
  aiMatch,
  onSelect,
  onArrowNav,
}: CourseListCardProps) {
  const letter = getLetterGrade(course.allTimeAverageGrade);
  const pct = getEnrollmentPercent(course.enrolledCount, course.maxEnroll);
  const sectionBadge = formatSectionBadge(course.number);
  const waitlistedCount = course.waitlistedCount ?? 0;
  const maxWaitlist = course.maxWaitlist ?? 0;
  const article = letter && (letter[0] === "A" || letter[0] === "F") ? "an" : "a";

  // Only defer rendering via content-visibility: auto on cards strictly below the initial fold
  const deferredClass = index >= 10 ? "pp-deferred-card " : "";

  const handleIntent = () => {
    void preloadCourseDetails();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-current={isSelected ? "true" : undefined}
      onMouseEnter={handleIntent}
      onFocus={handleIntent}
      onClick={() => onSelect(course)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(course);
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          onArrowNav(index, e.key === "ArrowDown" ? 1 : -1, e.currentTarget);
        }
      }}
      className={`${deferredClass}group w-full rounded-[8px] border p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue-500)] cursor-pointer transition-[background-color,border-color,box-shadow] duration-150 ease-out ${
        isSelected
          ? "border-[var(--blue-500)]/45 bg-[color-mix(in_srgb,var(--blue-500)_6%,var(--foreground-color))] shadow-[0_1px_2px_rgb(0_0_0/4%)]"
          : "border-[var(--border-color)] bg-[var(--foreground-color)] hover:bg-[var(--button-hover-color)] hover:border-[var(--border-color)]"
      }`}
    >
      <div className="transition-transform duration-150 ease-out group-active:scale-[0.992]">
        {/* Top Row: Subject + CourseNumber + Section Badge | Avg Grade */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="bt-course-heading mb-1 flex items-baseline gap-1.5 text-[16px] leading-none">
              <span className="font-[660] text-[var(--heading-color)]">
                {course.subject} {course.courseNumber}
              </span>
              <span className="text-[14px] font-medium text-[var(--paragraph-color)]">
                {sectionBadge}
              </span>
            </div>
            <p className="m-0 truncate text-[14px] leading-[1.5] text-[var(--description-color)]">
              {course.title}
            </p>
          </div>

          {letter && course.allTimeAverageGrade !== null && (
            <HoverTooltip
              title="Average Grade"
              align="end"
              openDelay={260}
              content={() => (
                <>
                  Students have received {article}{" "}
                  <span className={`font-medium ${getGradeColorClass(letter)}`}>
                    {letter} ({course.allTimeAverageGrade!.toFixed(3)})
                  </span>{" "}
                  in this course on average across all semesters this course has been offered.
                </>
              )}
            >
              <span
                className={`shrink-0 text-[14px] font-semibold leading-none ${getGradeColorClass(letter)}`}
              >
                {letter}
              </span>
            </HoverTooltip>
          )}
        </div>

        {/* Footer Metadata Row with lazy-built HoverCards */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] leading-none text-[var(--paragraph-color)] tabular-nums">
          <HoverTooltip
            title="Enrollment"
            align="start"
            openDelay={260}
            content={() => (
              <div className="flex flex-col gap-1">
                <div>
                  <span className={`font-medium ${getEnrollmentColorClass(pct)}`}>
                    {course.enrolledCount}/{course.maxEnroll}
                  </span>{" "}
                  students are enrolled in this class for this semester.
                </div>
                {waitlistedCount > 0 && (
                  <div>
                    {waitlistedCount}/{maxWaitlist || waitlistedCount} students are on the waitlist.
                  </div>
                )}
                <div className="italic text-[var(--paragraph-color)]">
                  Updated 8 minutes ago.
                </div>
              </div>
            )}
          >
            <span className={`font-medium ${getEnrollmentColorClass(pct)}`}>
              {pct}% enrolled
            </span>
          </HoverTooltip>

          <span>{formatUnits(course.unitsMin, course.unitsMax)}</span>

          {course.activeReservedMaxCount > 0 && (
            <HoverTooltip
              title="Reserved Seating"
              align="center"
              openDelay={260}
              content={() => (
                <>
                  {course.activeReservedMaxCount} out of {course.maxEnroll} seats for this class
                  are reserved.
                </>
              )}
            >
              <span className="inline-flex items-center gap-1">
                <InfoCircleIcon size={13} className="shrink-0" />
                <span>Rsvd</span>
              </span>
            </HoverTooltip>
          )}

          {course.ratingsCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <StarIcon size={13} className="shrink-0" />
              <span>{course.ratingsCount}</span>
            </span>
          )}

          {lockedConflictCode && (
            <span className="inline-flex items-center gap-1 rounded border border-[var(--red-500)]/45 bg-[var(--red-500)]/10 px-1.5 py-0.5 text-[12px] font-medium leading-tight text-[var(--red-500)]">
              <LockIcon size={11} />
              <span>Overlaps {lockedConflictCode}</span>
            </span>
          )}
        </div>

        {/* AI Match Reason & Tags */}
        {aiMatch && (
          <div className="mt-2.5 border-t border-[var(--border-color)] pt-2">
            <div className="flex items-start gap-1.5 text-[12px] leading-[1.45] text-[var(--description-color)]">
              <SparksIcon
                size={13}
                className="mt-[2px] shrink-0 text-[var(--blue-500)]"
              />
              <span className="line-clamp-2">{aiMatch.reason}</span>
            </div>
            {aiMatch.tags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {aiMatch.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-[4px] bg-[color-mix(in_srgb,var(--blue-500)_10%,transparent)] px-1.5 py-0.5 text-[11px] font-medium leading-none text-[var(--blue-500)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

interface CourseListProps {
  courses: CatalogCourse[];
  semester: string;
  search: string;
  aiSearch: boolean;
  aiLoading?: boolean;
  aiResult?: AiSearchResponse | null;
  aiError?: AiSearchErrorResponse | null;
  aiMatchesById?: Map<string, AiSearchMatch> | null;
  selectedCourseId: string | null;
  hasActiveFilters: boolean;
  showFilterButton: boolean;
  compactMode?: boolean;
  onSearchChange: (value: string) => void;
  onToggleAiSearch: () => void;
  onRunAiSearch: () => void;
  onRunAiPrompt?: (query: string) => void;
  onClearAiResults?: () => void;
  onApplyAiFilters?: () => void;
  onSelectCourse: (course: CatalogCourse) => void;
  onOpenFilters: () => void;
  onClearFilters: () => void;
}

export const CourseList = memo(function CourseList({
  courses,
  semester,
  search,
  aiSearch,
  aiLoading = false,
  aiResult = null,
  aiError = null,
  aiMatchesById = null,
  selectedCourseId,
  hasActiveFilters,
  showFilterButton,
  compactMode = false,
  onSearchChange,
  onToggleAiSearch,
  onRunAiSearch,
  onRunAiPrompt,
  onClearAiResults,
  onApplyAiFilters,
  onSelectCourse,
  onOpenFilters,
  onClearFilters,
}: CourseListProps) {
  const [scrolled, setScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const [activeSchedule, setActiveSchedule] = useState<UserSchedule | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH_SIZE);
  const [prevCoursesRef, setPrevCoursesRef] = useState(courses);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Reset rendered batch window cleanly during render when filtered course list changes
  if (courses !== prevCoursesRef) {
    setPrevCoursesRef(courses);
    const selIdx = selectedCourseId
      ? courses.findIndex((c) => c.id === selectedCourseId)
      : -1;
    const minNeeded =
      selIdx >= INITIAL_BATCH_SIZE ? selIdx + 12 : INITIAL_BATCH_SIZE;
    if (visibleCount !== minNeeded) {
      setVisibleCount(minNeeded);
    }
  }

  useEffect(() => {
    const sync = () => setActiveSchedule(getActiveSchedule(loadSchedules()));
    const timer = window.setTimeout(sync, 0);
    const unsub = subscribeScheduleSync(sync);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  // Global `/` shortcut focuses Catalog search (C22 / keyboard guide)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Progressively expand rendered cards as the user approaches the bottom of the list
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollAreaRef.current;
    if (!sentinel || !root || visibleCount >= courses.length) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setVisibleCount(courses.length), 0);
      return () => window.clearTimeout(id);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(courses.length, prev + BATCH_INCREMENT));
        }
      },
      { root, rootMargin: "480px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [courses.length, visibleCount]);

  // Precompute locked compulsory schedule intervals once per activeSchedule change
  const lockedIntervals = useMemo(
    () => getScheduleLockedIntervals(activeSchedule),
    [activeSchedule]
  );

  const visibleCourses = useMemo(
    () => (visibleCount >= courses.length ? courses : courses.slice(0, visibleCount)),
    [courses, visibleCount]
  );

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const next = e.currentTarget.scrollTop > 4;
    if (next !== scrolledRef.current) {
      scrolledRef.current = next;
      setScrolled(next);
    }
  }, []);

  const handleArrowNav = useCallback(
    (idx: number, direction: 1 | -1, currentEl: HTMLElement) => {
      const nextIdx =
        direction === 1
          ? Math.min(courses.length - 1, idx + 1)
          : Math.max(0, idx - 1);
      if (nextIdx === idx || !courses[nextIdx]) return;
      if (nextIdx >= visibleCount - 4 && visibleCount < courses.length) {
        setVisibleCount((prev) => Math.min(courses.length, prev + BATCH_INCREMENT));
      }
      onSelectCourse(courses[nextIdx]);
      const sibling =
        direction === 1
          ? (currentEl.nextElementSibling as HTMLElement | null)
          : (currentEl.previousElementSibling as HTMLElement | null);
      sibling?.focus();
    },
    [courses, onSelectCourse, visibleCount]
  );

  const activeScheduleTerm = activeSchedule?.semester ?? null;

  return (
    <section
      aria-label="Course catalog results"
      className={`flex h-full min-h-0 shrink-0 flex-col bg-[var(--foreground-color)] ${
        compactMode ? "w-full" : "w-[384px]"
      }`}
    >
      {/* Top Sticky Search Section with scroll fade shadow */}
      <div
        data-scrolled={scrolled ? "true" : "false"}
        className="bt-list-fade relative z-[2] bg-[var(--foreground-color)] p-3 flex flex-col gap-2"
      >
        <div className="flex h-[48px] items-center gap-3 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-4 focus-within:border-2 focus-within:border-[var(--blue-500)] focus-within:px-[15px]">
          <span className="grid shrink-0 place-items-center text-[var(--label-color)]">
            <SearchIcon size={16} />
          </span>
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && aiSearch && search.trim() && !aiLoading) {
                onRunAiSearch();
              }
            }}
            placeholder={
              aiSearch
                ? `Ask AI about ${semester} classes...`
                : `Search ${semester} classes...`
            }
            aria-label={
              aiSearch
                ? `Ask AI about ${semester} classes`
                : `Search ${semester} classes`
            }
            className="h-full w-full min-w-0 border-none bg-transparent text-[14px] text-[var(--heading-color)] outline-none placeholder:text-[var(--paragraph-color)]"
          />
          <HoverTooltip
            compact
            align="end"
            openDelay={350}
            content={aiSearch ? "Disable AI Search" : "AI Search (Beta)"}
          >
            <button
              type="button"
              aria-label="AI Search"
              aria-pressed={aiSearch}
              onClick={onToggleAiSearch}
              className={`mr-[-8px] inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border cursor-pointer ${
                aiSearch
                  ? "border-transparent bg-[color-mix(in_srgb,var(--blue-500)_12%,transparent)] text-[var(--blue-500)]"
                  : "border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
              }`}
            >
              <SparksIcon size={15} />
            </button>
          </HoverTooltip>
        </div>

        {/* AI Search Expanded CTA */}
        {aiSearch && (
          <div className="bt-anim-ai-expand flex flex-col gap-2">
            <button
              type="button"
              disabled={!search.trim() || aiLoading}
              onClick={onRunAiSearch}
              className="inline-flex h-8 w-full items-center justify-center gap-2 rounded-[4px] border border-[var(--blue-500)] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-600)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {aiLoading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white"
                  />
                  <span>Searching with AI...</span>
                </>
              ) : (
                <>
                  <span>Search with AI (Beta)</span>
                  <ArrowRightIcon size={14} />
                </>
              )}
            </button>

            {!aiLoading && !aiResult && !aiError && !search.trim() && onRunAiPrompt && (
              <div className="flex flex-wrap gap-1.5">
                {AI_SEARCH_SAMPLE_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onRunAiPrompt(item.query)}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-color)] bg-[var(--button-color)] px-2 py-1 text-[11px] font-medium text-[var(--secondary-color)] hover:border-[var(--blue-500)]/40 hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer transition-colors"
                  >
                    <SparksIcon size={11} className="shrink-0 text-[var(--blue-500)]" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {showFilterButton && (
          <button
            type="button"
            onClick={onOpenFilters}
            className={`flex h-9 w-full items-center justify-center gap-2 rounded-[4px] border text-[14px] font-medium cursor-pointer ${
              hasActiveFilters
                ? "border-transparent bg-[color-mix(in_srgb,var(--blue-500)_12%,transparent)] text-[var(--blue-500)]"
                : "border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
            }`}
          >
            <FilterIcon size={15} />
            <span>Open Filters</span>
          </button>
        )}
      </div>

      {/* Scrollable Course Cards */}
      <div
        ref={scrollAreaRef}
        onScroll={handleScroll}
        className="bt-no-scrollbar relative z-[1] flex-1 min-h-0 overflow-y-auto px-3 pb-6"
      >
        {/* AI Error / Configuration Notice */}
        {aiSearch && aiError && !aiLoading && (
          <div
            role="alert"
            className="mb-3 rounded-[8px] border border-[var(--red-500)]/35 bg-[color-mix(in_srgb,var(--red-500)_7%,var(--foreground-color))] p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[13px] font-semibold text-[var(--heading-color)]">
                {aiError.error === "OPENROUTER_NOT_CONFIGURED"
                  ? "OpenRouter API Key Required"
                  : "AI Search Unavailable"}
              </div>
              {onClearAiResults && (
                <button
                  type="button"
                  aria-label="Dismiss AI error"
                  onClick={onClearAiResults}
                  className="rounded p-0.5 text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                >
                  <CloseIcon size={13} />
                </button>
              )}
            </div>
            <p className="mt-1 mb-0 text-[12px] leading-[1.5] text-[var(--description-color)]">
              {aiError.message}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={onRunAiSearch}
                className="inline-flex h-7 items-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[12px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                Retry
              </button>
              {onClearAiResults && (
                <button
                  type="button"
                  onClick={onClearAiResults}
                  className="inline-flex h-7 items-center rounded-[4px] px-2 text-[12px] font-medium text-[var(--paragraph-color)] hover:text-[var(--heading-color)] cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {/* AI Result Summary Banner */}
        {aiSearch && aiResult && !aiLoading && (
          <div className="mb-3 rounded-[8px] border border-[var(--blue-500)]/30 bg-[color-mix(in_srgb,var(--blue-500)_6%,var(--foreground-color))] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-[var(--blue-500)]">
                <SparksIcon size={13} className="shrink-0" />
                <span className="truncate">
                  AI Search · {courses.length}{" "}
                  {courses.length === 1 ? "match" : "matches"}
                </span>
              </div>
              {onClearAiResults && (
                <button
                  type="button"
                  onClick={onClearAiResults}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                >
                  <span>Reset</span>
                  <CloseIcon size={11} />
                </button>
              )}
            </div>
            <p className="mt-1.5 mb-0 text-[12.5px] leading-[1.5] text-[var(--description-color)]">
              {aiResult.summary}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              {hasSuggestedFilterChanges(aiResult.suggestedFilters) &&
                onApplyAiFilters && (
                  <button
                    type="button"
                    onClick={onApplyAiFilters}
                    className="inline-flex h-7 items-center gap-1.5 rounded-[4px] border border-[var(--blue-500)]/40 bg-[var(--foreground-color)] px-2.5 text-[12px] font-medium text-[var(--blue-500)] hover:bg-[color-mix(in_srgb,var(--blue-500)_10%,var(--foreground-color))] cursor-pointer"
                  >
                    <FilterIcon size={12} />
                    <span>Apply suggested filters</span>
                  </button>
                )}
              <span className="ml-auto text-[11px] text-[var(--label-color)] truncate max-w-[180px]">
                {aiResult.model}
              </span>
            </div>
          </div>
        )}

        {/* AI Loading Skeleton */}
        {aiSearch && aiLoading ? (
          <div className="flex flex-col gap-[10px]" aria-busy="true" aria-live="polite">
            <div className="flex items-center gap-2 rounded-[8px] border border-[var(--blue-500)]/25 bg-[color-mix(in_srgb,var(--blue-500)_5%,var(--foreground-color))] px-3 py-2.5 text-[12.5px] font-medium text-[var(--blue-500)]">
              <SparksIcon size={14} className="shrink-0 animate-pulse" />
              <span>Analyzing {semester} courses with AI...</span>
            </div>
            {[0, 1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-4 animate-pulse"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="h-4 w-28 rounded bg-[var(--button-hover-color)]" />
                  <div className="h-4 w-7 rounded bg-[var(--button-hover-color)]" />
                </div>
                <div className="mt-2 h-3.5 w-3/4 rounded bg-[var(--button-hover-color)]" />
                <div className="mt-3 flex gap-3">
                  <div className="h-3 w-20 rounded bg-[var(--button-hover-color)]" />
                  <div className="h-3 w-14 rounded bg-[var(--button-hover-color)]" />
                </div>
                <div className="mt-3 border-t border-[var(--border-color)] pt-2">
                  <div className="h-3 w-full rounded bg-[var(--button-hover-color)]" />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <p className="m-0 text-[16px] font-medium text-[var(--heading-color)]">
              No classes found
            </p>
            <p className="m-0 text-[14px] leading-relaxed text-[var(--paragraph-color)]">
              {aiResult
                ? "No AI-matched courses fit the active sidebar filters. Try clearing filters or rephrasing your question."
                : `Try adjusting your search query or clearing active filters to see more ${semester} courses.`}
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--blue-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                >
                  Clear filters
                </button>
              )}
              {aiResult && onClearAiResults && (
                <button
                  type="button"
                  onClick={onClearAiResults}
                  className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                >
                  Reset AI results
                </button>
              )}
              {!hasActiveFilters && !aiResult && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--blue-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-[10px]">
            {visibleCourses.map((course, idx) => {
              const lockedConflictCode =
                activeScheduleTerm &&
                lockedIntervals.length > 0 &&
                `${course.semester} ${course.year}` === activeScheduleTerm
                  ? findLockedConflictCodeFast(lockedIntervals, course)
                  : null;

              return (
                <CourseListCard
                  key={course.id}
                  course={course}
                  index={idx}
                  isSelected={course.id === selectedCourseId}
                  lockedConflictCode={lockedConflictCode}
                  aiMatch={aiMatchesById?.get(course.id)}
                  onSelect={onSelectCourse}
                  onArrowNav={handleArrowNav}
                />
              );
            })}
            {visibleCount < courses.length && (
              <div ref={sentinelRef} aria-hidden="true" className="h-4 w-full shrink-0" />
            )}
          </div>
        )}
      </div>
    </section>
  );
});
