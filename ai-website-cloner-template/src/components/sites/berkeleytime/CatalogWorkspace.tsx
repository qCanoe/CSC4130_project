"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  CatalogCourse,
  CatalogFilterState,
  CourseDetailData,
  DetailTab,
} from "@/lib/berkeleytime/types";
import {
  buildCourseUrl,
  DEFAULT_FILTERS,
  filterAndSortCourses,
} from "@/lib/berkeleytime/format-utils";
import {
  CATALOG_INDEX as CATALOG_DATA,
  getCatalogCourseById,
  getCourseDetail,
  getCoursesForTerm,
  isCourseDetailsLoaded,
  preloadCourseDetails,
  seedCourseDetail,
  subscribeCourseDetailsLoaded,
} from "@/lib/berkeleytime/catalog-store";
import {
  getActiveSchedule,
  loadSchedules,
  subscribeScheduleSync,
  toggleCourseInPrimarySchedule,
} from "@/lib/berkeleytime/scheduler-store";
import type {
  AiSearchErrorResponse,
  AiSearchMatch,
  AiSearchResponse,
} from "@/lib/berkeleytime/ai-search";
import {
  loadAlertIds,
  loadBookmarkIds,
  subscribeAlertsSync,
  subscribeBookmarksSync,
  toggleAlertId,
  toggleBookmarkId,
} from "@/lib/berkeleytime/user-store";
import { FilterSidebar } from "./FilterSidebar";
import { CourseList } from "./CourseList";
import { CourseDetail } from "./CourseDetail";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "./icons";

interface CatalogWorkspaceProps {
  initialCourseId?: string | null;
  initialDetail?: CourseDetailData | null;
}

type LayoutMode = "full" | "semi-compact" | "compact";

export function CatalogWorkspace({
  initialCourseId = null,
  initialDetail = null,
}: CatalogWorkspaceProps) {
  if (initialCourseId && initialDetail) {
    seedCourseDetail(initialCourseId, initialDetail);
  }

  const [filters, setFilters] = useState<CatalogFilterState>(() => {
    if (initialCourseId) {
      const matched = getCatalogCourseById(initialCourseId);
      if (matched) {
        return {
          ...DEFAULT_FILTERS,
          semester: `${matched.semester} ${matched.year}`,
        };
      }
    }
    return DEFAULT_FILTERS;
  });
  const [detailsReady, setDetailsReady] = useState<boolean>(() => isCourseDetailsLoaded());

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(
    initialCourseId
  );
  const [courseDirection, setCourseDirection] = useState<"down" | "up" | "none">("none");
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("full");
  const [compactDrawerOpen, setCompactDrawerOpen] = useState<boolean>(
    initialCourseId === null
  );
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [hasToggledFilters, setHasToggledFilters] = useState(false);

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => new Set());
  const [notifyIds, setNotifyIds] = useState<Set<string>>(() => new Set());
  const [scheduleIds, setScheduleIds] = useState<Set<string>>(() => new Set());

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiSearchResponse | null>(null);
  const [aiError, setAiError] = useState<AiSearchErrorResponse | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);

  const [modalInfo, setModalInfo] = useState<{ title: string; body: string } | null>(
    null
  );
  const [toast, setToast] = useState<{
    message: string;
    href?: string;
    actionLabel?: string;
  } | null>(null);

  const showToast = useCallback(
    (msg: string, action?: { href: string; actionLabel: string }) => {
      setToast({ message: msg, ...action });
    },
    []
  );

  useEffect(() => {
    const syncSchedules = () => {
      const allSchedules = loadSchedules();
      const ids = new Set<string>();
      for (const s of allSchedules) {
        for (const c of s.classes) ids.add(c.courseId);
      }
      setScheduleIds(ids);
    };
    const syncBookmarks = () => setBookmarkedIds(new Set(loadBookmarkIds()));
    const syncAlerts = () => setNotifyIds(new Set(loadAlertIds()));

    const timer = window.setTimeout(() => {
      syncSchedules();
      syncBookmarks();
      syncAlerts();
    }, 0);
    const unsubSchedules = subscribeScheduleSync(syncSchedules);
    const unsubBookmarks = subscribeBookmarksSync(syncBookmarks);
    const unsubAlerts = subscribeAlertsSync(syncAlerts);
    return () => {
      window.clearTimeout(timer);
      unsubSchedules();
      unsubBookmarks();
      unsubAlerts();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (detailsReady) return;
    return subscribeCourseDetailsLoaded(() => setDetailsReady(true));
  }, [detailsReady]);

  useEffect(() => {
    if (selectedCourseId && !isCourseDetailsLoaded()) {
      void preloadCourseDetails();
    }
  }, [selectedCourseId]);

  // Exact Berkeleytime responsive breakpoints via matchMedia (only fires on breakpoint crossings!)
  useEffect(() => {
    const mqFull = window.matchMedia("(min-width: 1400px)");
    const mqSemi = window.matchMedia("(min-width: 992px)");
    const updateMode = () => {
      if (mqFull.matches) {
        setLayoutMode("full");
      } else if (mqSemi.matches) {
        setLayoutMode("semi-compact");
      } else {
        setLayoutMode("compact");
      }
    };
    updateMode();
    mqFull.addEventListener("change", updateMode);
    mqSemi.addEventListener("change", updateMode);
    return () => {
      mqFull.removeEventListener("change", updateMode);
      mqSemi.removeEventListener("change", updateMode);
    };
  }, []);

  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort();
    };
  }, []);

  const deferredFilters = useDeferredValue(filters);

  const activeAiResult = useMemo(
    () =>
      deferredFilters.aiSearch &&
      aiResult &&
      aiResult.semester === deferredFilters.semester
        ? aiResult
        : null,
    [deferredFilters.aiSearch, deferredFilters.semester, aiResult]
  );

  const aiMatchesById = useMemo<Map<string, AiSearchMatch> | null>(() => {
    if (!activeAiResult) return null;
    const map = new Map<string, AiSearchMatch>();
    for (const m of activeAiResult.results) {
      map.set(m.courseId, m);
    }
    return map;
  }, [activeAiResult]);

  const filteredCourses = useMemo(() => {
    const effectiveFilters = deferredFilters.aiSearch
      ? { ...deferredFilters, search: "" }
      : deferredFilters;

    const base = filterAndSortCourses(
      CATALOG_DATA.courses,
      effectiveFilters,
      getCoursesForTerm(deferredFilters.semester)
    );

    if (!activeAiResult) {
      return base;
    }

    const rankById = new Map<string, number>();
    activeAiResult.results.forEach((m, idx) => {
      rankById.set(m.courseId, idx);
    });

    const matched = base.filter((c) => rankById.has(c.id));
    if (deferredFilters.sortBy === "relevance") {
      const dir = deferredFilters.sortOrder === "asc" ? -1 : 1;
      matched.sort((a, b) => ((rankById.get(a.id) ?? 0) - (rankById.get(b.id) ?? 0)) * dir);
    }
    return matched;
  }, [deferredFilters, activeAiResult]);

  const selectedCourse = useMemo<CatalogCourse | null>(() => {
    if (!selectedCourseId) return null;
    return getCatalogCourseById(selectedCourseId) ?? null;
  }, [selectedCourseId]);

  const selectedDetail = useMemo(
    () => (selectedCourse ? getCourseDetail(selectedCourse) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedCourse, detailsReady]
  );

  const filteredCoursesRef = useRef(filteredCourses);
  useEffect(() => {
    filteredCoursesRef.current = filteredCourses;
  }, [filteredCourses]);

  const selectedCourseRef = useRef(selectedCourse);
  useEffect(() => {
    selectedCourseRef.current = selectedCourse;
  }, [selectedCourse]);

  const activeTabRef = useRef(activeTab);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const layoutModeRef = useRef(layoutMode);
  useEffect(() => {
    layoutModeRef.current = layoutMode;
  }, [layoutMode]);

  const hasActiveFilters = Boolean(
    filters.department ||
      filters.requirements.length > 0 ||
      filters.levels.length > 0 ||
      filters.unitsMin > 0 ||
      filters.unitsMax < 5 ||
      filters.days.length > 0 ||
      filters.startTime ||
      filters.endTime ||
      filters.sortBy !== "relevance"
  );

  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const handleFilterChange = useCallback((patch: Partial<CatalogFilterState>) => {
    if (patch.semester && patch.semester !== filtersRef.current.semester) {
      aiAbortRef.current?.abort();
      setAiLoading(false);
      setAiError(null);
    }
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      semester: prev.semester,
      search: prev.search,
      aiSearch: prev.aiSearch,
    }));
  }, []);

  const handleSearchChange = useCallback(
    (val: string) => handleFilterChange({ search: val }),
    [handleFilterChange]
  );

  const handleClearAiResults = useCallback(() => {
    aiAbortRef.current?.abort();
    setAiLoading(false);
    setAiResult(null);
    setAiError(null);
  }, []);

  const handleToggleAiSearch = useCallback(() => {
    setFilters((prev) => {
      const nextAi = !prev.aiSearch;
      if (!nextAi) {
        aiAbortRef.current?.abort();
        setAiLoading(false);
        setAiResult(null);
        setAiError(null);
      }
      return { ...prev, aiSearch: nextAi };
    });
  }, []);

  const executeAiSearch = useCallback(
    async (overrideQuery?: string) => {
      const current = filtersRef.current;
      const query = (overrideQuery ?? current.search).trim();
      if (!query) {
        showToast("Enter a topic or question to search with AI");
        return;
      }

      if (overrideQuery !== undefined && overrideQuery !== current.search) {
        setFilters((prev) => ({ ...prev, search: overrideQuery, aiSearch: true }));
      }

      aiAbortRef.current?.abort();
      const controller = new AbortController();
      aiAbortRef.current = controller;

      setAiLoading(true);
      setAiError(null);

      try {
        const activeSched = getActiveSchedule(loadSchedules());
        const lockedCourseCodes = activeSched
          ? activeSched.classes
              .filter((c) => c.locked)
              .map((c) => {
                const course = getCatalogCourseById(c.courseId);
                return course ? `${course.subject} ${course.courseNumber}` : null;
              })
              .filter((x): x is string => Boolean(x))
          : [];

        const res = await fetch("/api/ai-search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            query,
            semester: current.semester,
            currentFilters: {
              department: current.department,
              requirements: current.requirements,
              levels: current.levels,
              unitsMin: current.unitsMin,
              unitsMax: current.unitsMax,
              days: current.days,
              startTime: current.startTime,
              endTime: current.endTime,
            },
            lockedCourseCodes,
          }),
        });

        const payload = (await res.json().catch(() => null)) as
          | AiSearchResponse
          | AiSearchErrorResponse
          | null;

        if (controller.signal.aborted) return;

        if (!res.ok || !payload || "error" in payload) {
          const errObj: AiSearchErrorResponse =
            payload && "error" in payload
              ? payload
              : {
                  error: "OPENROUTER_UPSTREAM_ERROR",
                  message: `AI search failed (HTTP ${res.status}). Please try again.`,
                };
          setAiError(errObj);
          setAiResult(null);
          return;
        }

        setAiResult(payload);
        setAiError(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setAiError({
          error: "OPENROUTER_UPSTREAM_ERROR",
          message:
            err instanceof Error
              ? err.message
              : "Network error while contacting AI search.",
        });
        setAiResult(null);
      } finally {
        if (!controller.signal.aborted) {
          setAiLoading(false);
        }
      }
    },
    [showToast]
  );

  const handleRunAiSearch = useCallback(() => {
    void executeAiSearch();
  }, [executeAiSearch]);

  const handleRunAiPrompt = useCallback(
    (promptQuery: string) => {
      void executeAiSearch(promptQuery);
    },
    [executeAiSearch]
  );

  const handleApplyAiFilters = useCallback(() => {
    const suggested = activeAiResult?.suggestedFilters;
    if (!suggested) return;
    setFilters((prev) => ({
      ...prev,
      ...(suggested.department !== undefined ? { department: suggested.department } : {}),
      ...(suggested.requirements !== undefined
        ? { requirements: suggested.requirements }
        : {}),
      ...(suggested.levels !== undefined ? { levels: suggested.levels } : {}),
      ...(suggested.unitsMin !== undefined ? { unitsMin: suggested.unitsMin } : {}),
      ...(suggested.unitsMax !== undefined ? { unitsMax: suggested.unitsMax } : {}),
      ...(suggested.days !== undefined ? { days: suggested.days } : {}),
      ...(suggested.startTime !== undefined ? { startTime: suggested.startTime } : {}),
      ...(suggested.endTime !== undefined ? { endTime: suggested.endTime } : {}),
      ...(suggested.sortBy !== undefined ? { sortBy: suggested.sortBy } : {}),
    }));
    showToast("Applied AI-suggested filters");
  }, [activeAiResult, showToast]);

  const handleOpenFilters = useCallback(() => {
    setHasToggledFilters(true);
    setFiltersExpanded(true);
  }, []);

  const handleSelectCourse = useCallback((course: CatalogCourse) => {
    void preloadCourseDetails();
    const prevId = selectedCourseRef.current?.id ?? null;
    if (prevId && prevId !== course.id) {
      const list = filteredCoursesRef.current;
      const prevIdx = list.findIndex((c) => c.id === prevId);
      const nextIdx = list.findIndex((c) => c.id === course.id);
      if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
        setCourseDirection(nextIdx > prevIdx ? "down" : "up");
      } else {
        setCourseDirection("none");
      }
    } else if (!prevId) {
      setCourseDirection("none");
    }

    setSelectedCourseId(course.id);
    if (activeTabRef.current === "ratings") {
      setActiveTab("overview");
    }
    if (layoutModeRef.current === "compact") {
      setCompactDrawerOpen(false);
      setFiltersExpanded(false);
    }
    const nextUrl = buildCourseUrl(course);
    if (window.location.pathname !== nextUrl) {
      window.history.pushState({ courseId: course.id }, "", nextUrl);
    }
  }, []);

  const handleToggleBookmark = useCallback(() => {
    const course = selectedCourseRef.current;
    if (!course) return;
    const res = toggleBookmarkId(course.id);
    setBookmarkedIds(new Set(res.ids));
    if (res.bookmarked) {
      showToast(`Bookmarked ${course.subject} ${course.courseNumber}`, {
        href: "/gradtrak/dashboard?bookmarks=1",
        actionLabel: "View in Gradtrak",
      });
    } else {
      showToast(`Removed ${course.subject} ${course.courseNumber} from bookmarks`);
    }
  }, [showToast]);

  const handleToggleNotify = useCallback(() => {
    const course = selectedCourseRef.current;
    if (!course) return;
    const res = toggleAlertId(course.id);
    setNotifyIds(new Set(res.ids));
    showToast(
      res.notifying
        ? `Seat alerts enabled for ${course.subject} ${course.courseNumber}`
        : `Seat alerts disabled for ${course.subject} ${course.courseNumber}`
    );
  }, [showToast]);

  const handleToggleSchedule = useCallback(() => {
    const course = selectedCourseRef.current;
    if (!course) return;
    const res = toggleCourseInPrimarySchedule(course.id);
    const primary = loadSchedules()[0];
    if (res.added) {
      showToast(
        `Added ${course.subject} ${course.courseNumber} to "${res.scheduleName}"`,
        {
          href: primary ? `/schedules/${primary.id}` : "/schedules",
          actionLabel: "Open Scheduler",
        }
      );
    } else {
      showToast(
        `Removed ${course.subject} ${course.courseNumber} from "${res.scheduleName}"`
      );
    }
  }, [showToast]);

  const handleCopyLink = useCallback(() => {
    const course = selectedCourseRef.current;
    if (!course) return;
    const url = `${window.location.origin}${buildCourseUrl(course)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast("Opened Simulated SIS & copied local course link");
  }, [showToast]);

  const handleRequireSignIn = useCallback((reason: string) => {
    setModalInfo({ title: "CUHK-SZ Student Demo", body: reason });
  }, []);

  const handleSuggestEdit = useCallback(() => {
    setModalInfo({
      title: "Course attendance & recording feedback",
      body: "Attendance and lecture recording indicators in PlanPlayground are simulated from CUHK-SZ student course feedback.",
    });
  }, []);

  // Handle browser back/forward navigation
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const cid = (e.state as { courseId?: string } | null)?.courseId ?? null;
      setSelectedCourseId(cid);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return (
    <div className="flex min-h-0 flex-1 w-full flex-col overflow-hidden bg-[var(--background-color)]">
      {/* Main Split Workspace */}
      <div className="relative flex flex-1 min-h-0 w-full overflow-hidden">
        {/* Desktop Full Mode (>= 1400px): FilterSidebar (340px) + CourseList (384px) */}
        {layoutMode === "full" && (
          <div className="flex h-full shrink-0 border-r border-[var(--border-color)]">
            <FilterSidebar
              filters={filters}
              departments={CATALOG_DATA.departments}
              semesters={CATALOG_DATA.semesters}
              requirementsList={CATALOG_DATA.requirementsList}
              levelsList={CATALOG_DATA.levelsList}
              onChange={handleFilterChange}
              onClear={handleClearFilters}
            />
            <CourseList
              courses={filteredCourses}
              semester={filters.semester}
              search={filters.search}
              aiSearch={filters.aiSearch}
              aiLoading={aiLoading}
              aiResult={activeAiResult}
              aiError={aiError}
              aiMatchesById={aiMatchesById}
              selectedCourseId={selectedCourseId}
              hasActiveFilters={hasActiveFilters}
              showFilterButton={false}
              onSearchChange={handleSearchChange}
              onToggleAiSearch={handleToggleAiSearch}
              onRunAiSearch={handleRunAiSearch}
              onRunAiPrompt={handleRunAiPrompt}
              onClearAiResults={handleClearAiResults}
              onApplyAiFilters={handleApplyAiFilters}
              onSelectCourse={handleSelectCourse}
              onOpenFilters={handleOpenFilters}
              onClearFilters={handleClearFilters}
            />
          </div>
        )}

        {/* Semi-compact Mode (992px - 1399px): 384px Left Panel switching between CourseList & Filters */}
        {layoutMode === "semi-compact" && (
          <div className="flex h-full w-[384px] shrink-0 flex-col border-r border-[var(--border-color)] overflow-hidden">
            {filtersExpanded ? (
              <div key="filters" className="pp-anim-panel-left h-full w-full overflow-hidden">
                <FilterSidebar
                  filters={filters}
                  departments={CATALOG_DATA.departments}
                  semesters={CATALOG_DATA.semesters}
                  requirementsList={CATALOG_DATA.requirementsList}
                  levelsList={CATALOG_DATA.levelsList}
                  onChange={handleFilterChange}
                  onClear={handleClearFilters}
                  compactMode
                  onSaveCompactFilters={() => {
                    setHasToggledFilters(true);
                    setFiltersExpanded(false);
                  }}
                />
              </div>
            ) : (
              <div
                key="list"
                className={`${hasToggledFilters ? "pp-anim-panel-right " : ""}h-full w-full overflow-hidden`}
              >
                <CourseList
                  courses={filteredCourses}
                  semester={filters.semester}
                  search={filters.search}
                  aiSearch={filters.aiSearch}
                  aiLoading={aiLoading}
                  aiResult={activeAiResult}
                  aiError={aiError}
                  aiMatchesById={aiMatchesById}
                  selectedCourseId={selectedCourseId}
                  hasActiveFilters={hasActiveFilters}
                  showFilterButton
                  onSearchChange={handleSearchChange}
                  onToggleAiSearch={handleToggleAiSearch}
                  onRunAiSearch={handleRunAiSearch}
                  onRunAiPrompt={handleRunAiPrompt}
                  onClearAiResults={handleClearAiResults}
                  onApplyAiFilters={handleApplyAiFilters}
                  onSelectCourse={handleSelectCourse}
                  onOpenFilters={handleOpenFilters}
                  onClearFilters={handleClearFilters}
                />
              </div>
            )}
          </div>
        )}

        {/* Compact Mobile Mode (< 992px): Left 30px edge trigger + Smooth Animated Slide-over Drawer */}
        {layoutMode === "compact" && (
          <>
            <button
              type="button"
              aria-label="Open course catalog drawer"
              onClick={() => setCompactDrawerOpen(true)}
              className="flex h-full w-[30px] shrink-0 items-center justify-center border-r border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
            >
              <ChevronRightIcon size={16} />
            </button>

            {/* Backdrop overlay fading smoothly */}
            <div
              aria-hidden={!compactDrawerOpen}
              onClick={() => {
                setCompactDrawerOpen(false);
                setFiltersExpanded(false);
              }}
              className={`absolute inset-0 z-[25] bg-black/20 transition-opacity duration-200 ${
                compactDrawerOpen
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
            />

            {/* Animated Drawer Panel (320ms cubic-bezier(0.22, 1, 0.36, 1)) */}
            <div
              aria-hidden={!compactDrawerOpen}
              className={`absolute inset-y-0 left-0 z-[30] flex w-full max-w-[420px] flex-row bg-[var(--foreground-color)] shadow-xl transition-transform duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                compactDrawerOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
              }`}
            >
              <div className="flex-1 min-w-0 h-full overflow-hidden">
                {filtersExpanded ? (
                  <FilterSidebar
                    filters={filters}
                    departments={CATALOG_DATA.departments}
                    semesters={CATALOG_DATA.semesters}
                    requirementsList={CATALOG_DATA.requirementsList}
                    levelsList={CATALOG_DATA.levelsList}
                    onChange={handleFilterChange}
                    onClear={handleClearFilters}
                    compactMode
                    onSaveCompactFilters={() => setFiltersExpanded(false)}
                  />
                ) : (
                  <CourseList
                    courses={filteredCourses}
                    semester={filters.semester}
                    search={filters.search}
                    aiSearch={filters.aiSearch}
                    aiLoading={aiLoading}
                    aiResult={activeAiResult}
                    aiError={aiError}
                    aiMatchesById={aiMatchesById}
                    selectedCourseId={selectedCourseId}
                    hasActiveFilters={hasActiveFilters}
                    showFilterButton
                    compactMode
                    onSearchChange={handleSearchChange}
                    onToggleAiSearch={handleToggleAiSearch}
                    onRunAiSearch={handleRunAiSearch}
                    onRunAiPrompt={handleRunAiPrompt}
                    onClearAiResults={handleClearAiResults}
                    onApplyAiFilters={handleApplyAiFilters}
                    onSelectCourse={handleSelectCourse}
                    onOpenFilters={handleOpenFilters}
                    onClearFilters={handleClearFilters}
                  />
                )}
              </div>

              {/* Right 30px drawer close handle */}
              <button
                type="button"
                aria-label="Close course catalog drawer"
                onClick={() => {
                  setCompactDrawerOpen(false);
                  setFiltersExpanded(false);
                }}
                className="flex h-full w-[30px] shrink-0 items-center justify-center border-l border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                <ChevronLeftIcon size={16} />
              </button>
            </div>
          </>
        )}

        {/* Fluid Right Detail Pane */}
        <CourseDetail
          course={selectedCourse}
          detail={selectedDetail}
          activeTab={activeTab}
          transitionDirection={courseDirection}
          bookmarked={selectedCourse ? bookmarkedIds.has(selectedCourse.id) : false}
          notifying={selectedCourse ? notifyIds.has(selectedCourse.id) : false}
          inSchedule={selectedCourse ? scheduleIds.has(selectedCourse.id) : false}
          onChangeTab={setActiveTab}
          onToggleBookmark={handleToggleBookmark}
          onToggleNotify={handleToggleNotify}
          onToggleSchedule={handleToggleSchedule}
          onCopyLink={handleCopyLink}
          onRequireSignIn={handleRequireSignIn}
          onSuggestEdit={handleSuggestEdit}
        />
      </div>

      {/* Modal Dialog with jumpIn animation */}
      {modalInfo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bt-modal-title"
          className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-black/40 p-4"
          onClick={() => setModalInfo(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bt-anim-jump-in w-full max-w-[440px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="bt-modal-title"
                className="m-0 text-[18px] font-semibold text-[var(--heading-color)]"
              >
                {modalInfo.title}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalInfo(null)}
                className="rounded p-1 text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
              >
                <CloseIcon size={15} />
              </button>
            </div>
            <p className="mt-3 mb-5 text-[14px] leading-relaxed text-[var(--paragraph-color)]">
              {modalInfo.body}
            </p>
            <div className="flex justify-end gap-2">
              <Link
                href="/schedules/fall-2026-main"
                onClick={() => setModalInfo(null)}
                className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
              >
                Open Scheduler
              </Link>
              <button
                type="button"
                onClick={() => setModalInfo(null)}
                className="inline-flex h-8 items-center rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Animated Toast Notification */}
      {toast && (
        <div
          role="status"
          className="bt-anim-toast fixed right-5 bottom-5 z-[1100] flex items-center gap-3 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-4 py-2.5 text-[13px] font-medium text-[var(--heading-color)] shadow-lg"
        >
          <span>{toast.message}</span>
          {toast.href && toast.actionLabel && (
            <Link
              href={toast.href}
              className="shrink-0 font-semibold text-[var(--blue-500)] no-underline hover:underline"
            >
              {toast.actionLabel} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
