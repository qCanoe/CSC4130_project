"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type {
  CatalogCourse,
  CatalogFilterState,
  DetailTab,
} from "@/lib/berkeleytime/types";
import {
  buildCourseUrl,
  CATALOG_DATA,
  DEFAULT_FILTERS,
  filterAndSortCourses,
  getCourseDetail,
} from "@/lib/berkeleytime/utils";
import {
  loadSchedules,
  subscribeScheduleSync,
  toggleCourseInPrimarySchedule,
} from "@/lib/berkeleytime/scheduler-store";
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
}

type LayoutMode = "full" | "semi-compact" | "compact";

export function CatalogWorkspace({ initialCourseId = null }: CatalogWorkspaceProps) {
  const [filters, setFilters] = useState<CatalogFilterState>(() => {
    if (initialCourseId) {
      const matched = CATALOG_DATA.courses.find((c) => c.id === initialCourseId);
      if (matched) {
        return {
          ...DEFAULT_FILTERS,
          semester: `${matched.semester} ${matched.year}`,
        };
      }
    }
    return DEFAULT_FILTERS;
  });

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

  // Exact Berkeleytime responsive breakpoints: >=1400 full, 992..1399 semi-compact, <992 compact
  useEffect(() => {
    const updateMode = () => {
      const w = window.innerWidth;
      if (w >= 1400) {
        setLayoutMode("full");
      } else if (w >= 992) {
        setLayoutMode("semi-compact");
      } else {
        setLayoutMode("compact");
      }
    };
    updateMode();
    window.addEventListener("resize", updateMode);
    return () => window.removeEventListener("resize", updateMode);
  }, []);

  const filteredCourses = useMemo(
    () => filterAndSortCourses(CATALOG_DATA.courses, filters),
    [filters]
  );

  const selectedCourse = useMemo<CatalogCourse | null>(() => {
    if (!selectedCourseId) return null;
    return (
      CATALOG_DATA.courses.find((c) => c.id === selectedCourseId) ?? null
    );
  }, [selectedCourseId]);

  const selectedDetail = useMemo(
    () => (selectedCourse ? getCourseDetail(selectedCourse) : null),
    [selectedCourse]
  );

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

  const handleFilterChange = useCallback((patch: Partial<CatalogFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      semester: prev.semester,
      search: prev.search,
    }));
  }, []);

  const handleSelectCourse = useCallback(
    (course: CatalogCourse) => {
      if (selectedCourseId && selectedCourseId !== course.id) {
        const prevIdx = filteredCourses.findIndex((c) => c.id === selectedCourseId);
        const nextIdx = filteredCourses.findIndex((c) => c.id === course.id);
        if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
          setCourseDirection(nextIdx > prevIdx ? "down" : "up");
        } else {
          setCourseDirection("none");
        }
      } else if (!selectedCourseId) {
        setCourseDirection("none");
      }

      setSelectedCourseId(course.id);
      if (activeTab === "ratings") {
        setActiveTab("overview");
      }
      if (layoutMode === "compact") {
        setCompactDrawerOpen(false);
        setFiltersExpanded(false);
      }
      const nextUrl = buildCourseUrl(course);
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({ courseId: course.id }, "", nextUrl);
      }
    },
    [activeTab, filteredCourses, layoutMode, selectedCourseId]
  );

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
              selectedCourseId={selectedCourseId}
              hasActiveFilters={hasActiveFilters}
              showFilterButton={false}
              onSearchChange={(val) => handleFilterChange({ search: val })}
              onToggleAiSearch={() =>
                handleFilterChange({ aiSearch: !filters.aiSearch })
              }
              onRunAiSearch={() =>
                showToast(
                  filters.search.trim()
                    ? `Filtered ${filteredCourses.length} matching classes for "${filters.search.trim()}"`
                    : "Enter a topic or question to search with AI"
                )
              }
              onSelectCourse={handleSelectCourse}
              onOpenFilters={() => setFiltersExpanded(true)}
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
                  selectedCourseId={selectedCourseId}
                  hasActiveFilters={hasActiveFilters}
                  showFilterButton
                  onSearchChange={(val) => handleFilterChange({ search: val })}
                  onToggleAiSearch={() =>
                    handleFilterChange({ aiSearch: !filters.aiSearch })
                  }
                  onRunAiSearch={() =>
                    showToast(`Showing ${filteredCourses.length} classes`)
                  }
                  onSelectCourse={handleSelectCourse}
                  onOpenFilters={() => {
                    setHasToggledFilters(true);
                    setFiltersExpanded(true);
                  }}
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
                    selectedCourseId={selectedCourseId}
                    hasActiveFilters={hasActiveFilters}
                    showFilterButton
                    compactMode
                    onSearchChange={(val) => handleFilterChange({ search: val })}
                    onToggleAiSearch={() =>
                      handleFilterChange({ aiSearch: !filters.aiSearch })
                    }
                    onRunAiSearch={() =>
                      showToast(`Showing ${filteredCourses.length} classes`)
                    }
                    onSelectCourse={handleSelectCourse}
                    onOpenFilters={() => setFiltersExpanded(true)}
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
          onToggleBookmark={() => {
            if (!selectedCourse) return;
            const res = toggleBookmarkId(selectedCourse.id);
            setBookmarkedIds(new Set(res.ids));
            if (res.bookmarked) {
              showToast(
                `Bookmarked ${selectedCourse.subject} ${selectedCourse.courseNumber}`,
                {
                  href: "/gradtrak/dashboard?bookmarks=1",
                  actionLabel: "View in Gradtrak",
                }
              );
            } else {
              showToast(
                `Removed ${selectedCourse.subject} ${selectedCourse.courseNumber} from bookmarks`
              );
            }
          }}
          onToggleNotify={() => {
            if (!selectedCourse) return;
            const res = toggleAlertId(selectedCourse.id);
            setNotifyIds(new Set(res.ids));
            showToast(
              res.notifying
                ? `Seat alerts enabled for ${selectedCourse.subject} ${selectedCourse.courseNumber}`
                : `Seat alerts disabled for ${selectedCourse.subject} ${selectedCourse.courseNumber}`
            );
          }}
          onToggleSchedule={() => {
            if (!selectedCourse) return;
            const res = toggleCourseInPrimarySchedule(selectedCourse.id);
            const primary = loadSchedules()[0];
            if (res.added) {
              showToast(
                `Added ${selectedCourse.subject} ${selectedCourse.courseNumber} to "${res.scheduleName}"`,
                {
                  href: primary ? `/schedules/${primary.id}` : "/schedules",
                  actionLabel: "Open Scheduler",
                }
              );
            } else {
              showToast(
                `Removed ${selectedCourse.subject} ${selectedCourse.courseNumber} from "${res.scheduleName}"`
              );
            }
          }}
          onCopyLink={() => {
            if (!selectedCourse) return;
            const url = `${window.location.origin}${buildCourseUrl(selectedCourse)}`;
            navigator.clipboard?.writeText(url).catch(() => {});
            showToast("Opened Simulated SIS & copied local course link");
          }}
          onRequireSignIn={(reason) =>
            setModalInfo({ title: "CUHK-SZ Student Demo", body: reason })
          }
          onSuggestEdit={() =>
            setModalInfo({
              title: "Course attendance & recording feedback",
              body: "Attendance and lecture recording indicators in PlanPlayground are simulated from CUHK-SZ student course feedback.",
            })
          }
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
