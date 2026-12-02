"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  CatalogCourse,
  CatalogFilterState,
  DetailTab,
  ThemePreference,
} from "@/lib/berkeleytime/types";
import {
  createDefaultSchedules,
  formatClassesAndUnits,
  generateScheduleIcs,
  getScheduleColorHex,
  getScheduleUnits,
  loadSchedules,
  saveSchedules,
  SCHEDULE_COLORS,
  subscribeScheduleSync,
  type CustomScheduleEvent,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import {
  buildCourseUrl,
  CATALOG_DATA,
  DEFAULT_FILTERS,
  filterAndSortCourses,
  formatMeetingTime,
  formatSectionBadge,
  formatUnits,
  getCourseDetail,
  getEnrollmentColorClass,
  getEnrollmentPercent,
  getGradeColorClass,
  getLetterGrade,
} from "@/lib/berkeleytime/utils";
import {
  loadAlertIds,
  loadBookmarkIds,
  subscribeAlertsSync,
  subscribeBookmarksSync,
  toggleAlertId,
  toggleBookmarkId,
} from "@/lib/berkeleytime/user-store";
import { WeeklyScheduleGrid } from "./WeeklyScheduleGrid";
import { MonthlyCalendarGrid } from "./MonthlyCalendarGrid";
import { FilterSidebar } from "./FilterSidebar";
import { CourseDetail } from "./CourseDetail";
import {
  AddCustomEventModal,
  CloneScheduleModal,
  GenerateModal,
  ShareScheduleModal,
} from "./ScheduleModals";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  ColumnsIcon,
  CopyIcon,
  EditPencilIcon,
  EyeIcon,
  FilterIcon,
  MoreHorizIcon,
  PlusIcon,
  SearchIcon,
  ShareUploadIcon,
  ShuffleIcon,
  SidebarToggleIcon,
  SparksIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from "./icons";

interface ScheduleEditorClientProps {
  scheduleId: string;
}

type EditorMode = "schedule" | "calendar";

export function ScheduleEditorClient({ scheduleId }: ScheduleEditorClientProps) {
  const router = useRouter();
  const [schedules, setSchedules] = useState<UserSchedule[]>(() =>
    createDefaultSchedules()
  );
  const [mode, setMode] = useState<EditorMode>("schedule");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const modeTabRefs = useRef<Record<EditorMode, HTMLButtonElement | null>>({
    schedule: null,
    calendar: null,
  });
  const [modeBar, setModeBar] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 0, width: 0, ready: false, animate: false });

  useEffect(() => {
    const measure = () => {
      const el = modeTabRefs.current[mode];
      if (!el) return;
      setModeBar((prev) => ({
        left: el.offsetLeft + 10,
        width: Math.max(0, el.offsetWidth - 20),
        ready: true,
        animate: prev.ready,
      }));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [mode]);

  // Add class panel state
  const [addClassOpen, setAddClassOpen] = useState(false);
  const [addFiltersOpen, setAddFiltersOpen] = useState(false);
  const [addFilters, setAddFilters] = useState<CatalogFilterState>(DEFAULT_FILTERS);
  const [cardMenuId, setCardMenuId] = useState<string | null>(null);

  // Right 640px Course Detail Drawer ("See details", matching step_301_shot_1)
  const [detailCourseId, setDetailCourseId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => new Set());
  const [alertIds, setAlertIds] = useState<Set<string>>(() => new Set());

  // Inline rename / color picker / modals
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);
  const [addEventOpen, setAddEventOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Keep persisted theme applied to body
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("bt-theme") as ThemePreference | null;
      if (stored === "dark" || stored === "light") {
        document.body.setAttribute("data-theme", stored);
      } else if (stored === "system") {
        const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        document.body.setAttribute("data-theme", dark ? "dark" : "light");
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const sync = () => setSchedules(loadSchedules());
    const syncBookmarks = () => setBookmarkedIds(new Set(loadBookmarkIds()));
    const syncAlerts = () => setAlertIds(new Set(loadAlertIds()));
    const timer = window.setTimeout(() => {
      sync();
      syncBookmarks();
      syncAlerts();
    }, 0);
    const unsub = subscribeScheduleSync(sync);
    const unsubBm = subscribeBookmarksSync(syncBookmarks);
    const unsubAlerts = subscribeAlertsSync(syncAlerts);
    return () => {
      window.clearTimeout(timer);
      unsub();
      unsubBm();
      unsubAlerts();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const schedule = useMemo(
    () => schedules.find((s) => s.id === scheduleId) ?? schedules[0] ?? null,
    [schedules, scheduleId]
  );

  const updateCurrentSchedule = (updater: (cur: UserSchedule) => UserSchedule) => {
    if (!schedule) return;
    const next = schedules.map((s) =>
      s.id === schedule.id
        ? { ...updater(s), updatedAt: new Date().toISOString() }
        : s
    );
    saveSchedules(next);
    setSchedules(next);
  };

  const totalUnits = schedule ? getScheduleUnits(schedule) : 0;

  const effectiveAddFilters = useMemo<CatalogFilterState>(
    () => ({
      ...addFilters,
      semester: schedule?.semester ?? "Spring 2027",
    }),
    [addFilters, schedule?.semester]
  );

  const addCatalogCourses = useMemo(
    () => filterAndSortCourses(CATALOG_DATA.courses, effectiveAddFilters),
    [effectiveAddFilters]
  );

  const detailCourse: CatalogCourse | null = useMemo(
    () =>
      detailCourseId
        ? CATALOG_DATA.courses.find((c) => c.id === detailCourseId) ?? null
        : null,
    [detailCourseId]
  );
  const detailData = useMemo(
    () => (detailCourse ? getCourseDetail(detailCourse) : null),
    [detailCourse]
  );

  const handleToggleCourse = (courseId: string) => {
    if (!schedule) return;
    const exists = schedule.classes.some((c) => c.courseId === courseId);
    if (exists) {
      updateCurrentSchedule((cur) => ({
        ...cur,
        classes: cur.classes.filter((c) => c.courseId !== courseId),
      }));
      setToast("Removed class from schedule");
    } else {
      const palette: Array<typeof SCHEDULE_COLORS[number]["id"]> = [
        "blue",
        "purple",
        "green",
        "orange",
        "red",
        "pink",
      ];
      const nextColor = palette[schedule.classes.length % palette.length];
      updateCurrentSchedule((cur) => ({
        ...cur,
        classes: [
          ...cur.classes,
          { courseId, color: nextColor, selectedSectionId: null },
        ],
      }));
      setToast("Added class to schedule");
    }
  };

  const handleAddCustomEvent = (evt: CustomScheduleEvent) => {
    updateCurrentSchedule((cur) => ({
      ...cur,
      events: [...cur.events, evt],
    }));
    setToast(`Added "${evt.title}"`);
  };

  const handleExportIcs = () => {
    if (!schedule) return;
    const ics = generateScheduleIcs(schedule);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${schedule.name.replace(/\s+/g, "_")}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setToast(`Exported ${schedule.name.replace(/\s+/g, "_")}.ics`);
  };

  const handleCloneConfirm = (newName: string, includeEvents: boolean) => {
    if (!schedule) return;
    const cloned: UserSchedule = {
      id: `sched-${Date.now()}`,
      name: newName,
      semester: schedule.semester,
      classes: schedule.classes.map((c) => ({ ...c })),
      events: includeEvents ? schedule.events.map((e) => ({ ...e })) : [],
      updatedAt: new Date().toISOString(),
    };
    const next = [cloned, ...schedules];
    saveSchedules(next);
    setSchedules(next);
    setToast(`Cloned to "${newName}"`);
    router.push(`/schedules/${cloned.id}`);
  };

  const handleRenameSubmit = () => {
    const trimmed = renameValue.trim();
    if (!trimmed || !schedule) return;
    updateCurrentSchedule((cur) => ({ ...cur, name: trimmed }));
    setRenameOpen(false);
    setToast(`Renamed schedule to "${trimmed}"`);
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--background-color)]">
      {/* Custom 56px Full-Viewport Editor Header (NO global Navbar — matches step_291_shot_1) */}
      <header className="flex h-[56px] w-full shrink-0 items-center border-b border-[var(--border-color)] bg-[var(--foreground-color)]">
        {/* Left Sidebar Header Group (aligned 384px with sidebar when expanded) */}
        <div
          className={`flex h-full shrink-0 items-center gap-2 px-3 ${
            sidebarCollapsed ? "w-auto" : "w-[384px]"
          }`}
        >
          <Link
            href="/schedules"
            aria-label="Back to schedules"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
          >
            <ArrowLeftIcon size={15} />
          </Link>

          <button
            type="button"
            onClick={() => {
              if (!schedule) return;
              setRenameValue(schedule.name);
              setRenameOpen(true);
            }}
            className="min-w-0 flex-1 truncate text-left text-[15px] font-semibold text-[var(--heading-color)] hover:opacity-80 cursor-pointer"
          >
            {schedule?.name ?? "Schedule"}
          </button>

          <button
            type="button"
            aria-label="Rename schedule"
            onClick={() => {
              if (!schedule) return;
              setRenameValue(schedule.name);
              setRenameOpen(true);
            }}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <EditPencilIcon size={14} />
          </button>

          <button
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={sidebarCollapsed}
            onClick={() => {
              setSidebarCollapsed((v) => !v);
              setAddClassOpen(false);
            }}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border cursor-pointer ${
              sidebarCollapsed
                ? "border-[var(--border-color)] bg-[var(--button-hover-color)] text-[var(--heading-color)]"
                : "border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
            }`}
          >
            <SidebarToggleIcon size={15} />
          </button>
        </div>

        {/* Vertical Separator */}
        <div className="h-6 w-[1px] shrink-0 bg-[var(--border-color)]" />

        {/* Center Mode Tabs (Schedule / Calendar) with sliding blue bar */}
        <div className="relative ml-3 flex items-center gap-0.5">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 -bottom-[12px] h-[2px] rounded-full bg-[var(--blue-500)]"
            style={{
              width: `${modeBar.width}px`,
              transform: `translate3d(${modeBar.left}px, 0, 0)`,
              opacity: modeBar.ready ? 1 : 0,
              transition: modeBar.animate
                ? "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease"
                : "opacity 140ms ease",
            }}
          />
          {(
            [
              { id: "schedule", label: "Schedule" },
              { id: "calendar", label: "Calendar" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                modeTabRefs.current[t.id] = el;
              }}
              type="button"
              data-active={mode === t.id ? "true" : undefined}
              onClick={() => setMode(t.id)}
              className="bt-nav-item bt-nav-item-static cursor-pointer"
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Right 5 Action Buttons (Generate, Compare, Clone, Export, Share) */}
        <div className="ml-auto flex items-center gap-2.5 pr-3 overflow-x-auto bt-no-scrollbar">
          <button
            type="button"
            onClick={() => setGenerateOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-2 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <ShuffleIcon size={14} />
            <span>Generate</span>
          </button>

          <Link
            href={`/schedules/${schedule?.id ?? scheduleId}/compare`}
            className="inline-flex h-8 shrink-0 items-center gap-2 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
          >
            <ColumnsIcon size={14} />
            <span>Compare</span>
          </Link>

          <button
            type="button"
            onClick={() => setCloneOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-2 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <CopyIcon size={14} />
            <span>Clone</span>
          </button>

          <button
            type="button"
            onClick={handleExportIcs}
            className="inline-flex h-8 shrink-0 items-center gap-2 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <UploadIcon size={14} />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-2 rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
          >
            <span>Share</span>
            <ShareUploadIcon size={14} />
          </button>
        </div>
      </header>

      {/* Main Editor Body */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Smoothly Collapsible 384px Left Sidebar */}
        <aside
          aria-hidden={sidebarCollapsed}
          className={`flex h-full shrink-0 flex-col bg-[var(--foreground-color)] overflow-hidden transition-[width,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            sidebarCollapsed
              ? "w-0 opacity-0 pointer-events-none border-r-0"
              : "w-[384px] opacity-100 border-r border-[var(--border-color)]"
          }`}
        >
          <div key={addClassOpen ? "add" : "list"} className="bt-anim-tab-fade flex h-full w-[384px] flex-col overflow-hidden">
            {!addClassOpen ? (
              /* Default Schedule Sidebar (matching step_291_shot_1) */
              <div className="bt-thin-scrollbar flex h-full flex-col overflow-y-auto p-3 gap-3">
                {/* Context Bar: Fall 2026 | 0 classes, 0 unit */}
                <div className="flex items-center justify-between text-[13px] font-medium text-[var(--paragraph-color)]">
                  <span>{schedule?.semester ?? "Spring 2027"}</span>
                  <span className="tabular-nums">
                    {formatClassesAndUnits(
                      schedule?.classes.length ?? 0,
                      totalUnits
                    )}
                  </span>
                </div>

                {/* Two 48px Primary Blue Action Buttons */}
                <button
                  type="button"
                  onClick={() => {
                    setAddClassOpen(true);
                    setAddFiltersOpen(false);
                  }}
                  className="flex h-12 w-full shrink-0 items-center justify-between rounded-[6px] bg-[var(--blue-500)] px-4 text-[14px] font-medium text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
                >
                  <span>Add class</span>
                  <PlusIcon size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => setAddEventOpen(true)}
                  className="flex h-12 w-full shrink-0 items-center justify-between rounded-[6px] bg-[var(--blue-500)] px-4 text-[14px] font-medium text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
                >
                  <span>Add event</span>
                  <PlusIcon size={16} />
                </button>

                {/* Added Classes List */}
                {schedule && schedule.classes.length > 0 && (
                  <div className="mt-1 flex flex-col gap-2.5">
                    {schedule.classes.map((entry) => {
                      const course = CATALOG_DATA.courses.find(
                        (c) => c.id === entry.courseId
                      );
                      if (!course) return null;
                      const detail = getCourseDetail(course);
                      const colorHex = getScheduleColorHex(entry.color);

                      return (
                        <div
                          key={entry.courseId}
                          className={`relative flex overflow-visible rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] ${
                            entry.hidden ? "opacity-55" : ""
                          }`}
                        >
                          <div
                            className="w-2 shrink-0 rounded-l-[7px]"
                            style={{ backgroundColor: colorHex }}
                          />

                          <div className="flex flex-1 min-w-0 flex-col p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailCourseId(course.id);
                                  setDetailTab("overview");
                                }}
                                className="bt-course-heading truncate text-left text-[15px] font-semibold text-[var(--heading-color)] hover:underline cursor-pointer"
                              >
                                {course.subject} {course.courseNumber}{" "}
                                <span className="font-medium text-[var(--paragraph-color)]">
                                  {formatSectionBadge(course.number)}
                                </span>
                              </button>

                              <div className="flex shrink-0 items-center gap-1">
                                <div className="relative">
                                  <button
                                    type="button"
                                    aria-label="Change class color"
                                    onClick={() =>
                                      setColorPickerFor((p) =>
                                        p === entry.courseId ? null : entry.courseId
                                      )
                                    }
                                    className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--button-hover-color)] cursor-pointer"
                                  >
                                    <span
                                      className="h-3.5 w-3.5 rounded-full"
                                      style={{ backgroundColor: colorHex }}
                                    />
                                  </button>
                                  {colorPickerFor === entry.courseId && (
                                    <div
                                      className="bt-anim-dropdown-down absolute right-0 top-[calc(100%+4px)] z-[40] flex items-center gap-1.5 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1.5"
                                      style={{ boxShadow: "var(--menu-shadow)" }}
                                    >
                                      {SCHEDULE_COLORS.map((col) => (
                                        <button
                                          key={col.id}
                                          type="button"
                                          aria-label={col.label}
                                          onClick={() => {
                                            updateCurrentSchedule((cur) => ({
                                              ...cur,
                                              classes: cur.classes.map((c) =>
                                                c.courseId === entry.courseId
                                                  ? { ...c, color: col.id }
                                                  : c
                                              ),
                                            }));
                                            setColorPickerFor(null);
                                          }}
                                          className="h-4 w-4 rounded-full border border-black/10 hover:scale-110 cursor-pointer"
                                          style={{ backgroundColor: col.bg }}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  aria-label={entry.hidden ? "Show class" : "Hide class"}
                                  onClick={() =>
                                    updateCurrentSchedule((cur) => ({
                                      ...cur,
                                      classes: cur.classes.map((c) =>
                                        c.courseId === entry.courseId
                                          ? { ...c, hidden: !c.hidden }
                                          : c
                                      ),
                                    }))
                                  }
                                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                                >
                                  <EyeIcon off={Boolean(entry.hidden)} size={14} />
                                </button>

                                <button
                                  type="button"
                                  aria-label="Remove class"
                                  onClick={() => handleToggleCourse(entry.courseId)}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--red-500)] cursor-pointer"
                                >
                                  <TrashIcon size={14} />
                                </button>
                              </div>
                            </div>

                            <p className="mt-0.5 mb-0 truncate text-[13px] text-[var(--description-color)]">
                              {course.title}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2 text-[12px] text-[var(--paragraph-color)]">
                              <span>{formatMeetingTime(detail.primaryMeetings[0])}</span>
                              <span>·</span>
                              <span>{formatUnits(course.unitsMin, course.unitsMax)}</span>
                            </div>

                            {detail.sections.length > 0 && (
                              <select
                                aria-label={`Section for ${course.subject} ${course.courseNumber}`}
                                value={entry.selectedSectionId ?? ""}
                                onChange={(e) => {
                                  const val = e.target.value || null;
                                  updateCurrentSchedule((cur) => ({
                                    ...cur,
                                    classes: cur.classes.map((c) =>
                                      c.courseId === entry.courseId
                                        ? { ...c, selectedSectionId: val }
                                        : c
                                    ),
                                  }));
                                }}
                                className="mt-2 h-8 w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--background-color)] px-2 text-[12px] text-[var(--secondary-color)] outline-none focus:border-[var(--blue-500)]"
                              >
                                <option value="">Select discussion / lab</option>
                                {detail.sections.slice(0, 15).map((sec) => (
                                  <option key={sec.sectionId} value={sec.sectionId}>
                                    {sec.component} {sec.number} ·{" "}
                                    {formatMeetingTime(sec.meetings[0])}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Custom Events List */}
                {schedule && schedule.events.length > 0 && (
                  <div className="flex flex-col gap-2">
                    {schedule.events.map((evt) => (
                      <div
                        key={evt.id}
                        className="flex overflow-hidden rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
                      >
                        <div
                          className="w-2 shrink-0"
                          style={{ backgroundColor: getScheduleColorHex(evt.color) }}
                        />
                        <div className="flex flex-1 min-w-0 items-center justify-between gap-2 p-3">
                          <div className="min-w-0">
                            <div className="truncate text-[14px] font-medium text-[var(--heading-color)]">
                              {evt.title}
                            </div>
                            <div className="text-[12px] text-[var(--paragraph-color)]">
                              {formatMeetingTime({
                                days: evt.days,
                                startTime: evt.startTime,
                                endTime: evt.endTime,
                              })}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${evt.title}`}
                            onClick={() =>
                              updateCurrentSchedule((cur) => ({
                                ...cur,
                                events: cur.events.filter((e) => e.id !== evt.id),
                              }))
                            }
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--red-500)] cursor-pointer"
                          >
                            <TrashIcon size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Add a course to this schedule Sidebar (matching step_282_shot_1) */
              <div className="bt-anim-fade flex h-full flex-col overflow-hidden bg-[var(--foreground-color)]">
                <div className="flex h-[56px] shrink-0 items-center justify-between border-b border-[var(--border-color)] px-3">
                  <span className="text-[15px] font-semibold text-[var(--heading-color)]">
                    Add a course to this schedule
                  </span>
                  <button
                    type="button"
                    aria-label="Close add class panel"
                    onClick={() => {
                      setAddClassOpen(false);
                      setAddFiltersOpen(false);
                      setCardMenuId(null);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>

                {addFiltersOpen ? (
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <FilterSidebar
                      filters={effectiveAddFilters}
                      departments={CATALOG_DATA.departments}
                      semesters={CATALOG_DATA.semesters}
                      requirementsList={CATALOG_DATA.requirementsList}
                      levelsList={CATALOG_DATA.levelsList}
                      onChange={(patch) =>
                        setAddFilters((prev) => ({ ...prev, ...patch }))
                      }
                      onClear={() => setAddFilters(DEFAULT_FILTERS)}
                      compactMode
                      onSaveCompactFilters={() => setAddFiltersOpen(false)}
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col gap-2 p-3">
                      <div className="flex h-11 items-center gap-3 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 focus-within:border-2 focus-within:border-[var(--blue-500)] focus-within:px-[11px]">
                        <SearchIcon
                          size={15}
                          className="shrink-0 text-[var(--label-color)]"
                        />
                        <input
                          type="text"
                          autoFocus
                          value={addFilters.search}
                          onChange={(e) =>
                            setAddFilters((p) => ({ ...p, search: e.target.value }))
                          }
                          placeholder={`Search ${schedule?.semester ?? "Spring 2027"} classes...`}
                          className="h-full w-full min-w-0 border-none bg-transparent text-[14px] text-[var(--heading-color)] outline-none placeholder:text-[var(--paragraph-color)]"
                        />
                        <button
                          type="button"
                          aria-label="AI Search"
                          onClick={() =>
                            setAddFilters((p) => ({ ...p, aiSearch: !p.aiSearch }))
                          }
                          className={`mr-[-4px] inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border cursor-pointer ${
                            addFilters.aiSearch
                              ? "border-transparent bg-[color-mix(in_srgb,var(--blue-500)_12%,transparent)] text-[var(--blue-500)]"
                              : "border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                          }`}
                        >
                          <SparksIcon size={14} />
                        </button>
                      </div>

                      {addFilters.aiSearch && (
                        <button
                          type="button"
                          disabled={!addFilters.search.trim()}
                          onClick={() =>
                            setToast(
                              `Showing ${addCatalogCourses.length} matching classes`
                            )
                          }
                          className="bt-anim-ai-expand inline-flex h-8 w-full items-center justify-center gap-2 rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white disabled:opacity-50 cursor-pointer"
                        >
                          <span>Search with AI (Beta)</span>
                          <ArrowRightIcon size={13} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setAddFiltersOpen(true)}
                        className="flex h-9 w-full items-center justify-center gap-2 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-[14px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                      >
                        <FilterIcon size={14} />
                        <span>Open Filters</span>
                      </button>
                    </div>

                    <div className="bt-no-scrollbar flex-1 min-h-0 overflow-y-auto px-3 pb-6 flex flex-col gap-2.5">
                      {addCatalogCourses.map((course) => {
                        const added = Boolean(
                          schedule?.classes.some((c) => c.courseId === course.id)
                        );
                        const letter = getLetterGrade(course.allTimeAverageGrade);
                        const pct = getEnrollmentPercent(
                          course.enrolledCount,
                          course.maxEnroll
                        );
                        const isMenu = cardMenuId === course.id;

                        return (
                          <div
                            key={course.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleToggleCourse(course.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handleToggleCourse(course.id);
                              }
                            }}
                            className={`relative rounded-[8px] border p-4 text-left cursor-pointer ${
                              added
                                ? "border-[var(--blue-500)] bg-[color-mix(in_srgb,var(--blue-500)_6%,var(--foreground-color))]"
                                : "border-[var(--border-color)] bg-[var(--foreground-color)] hover:bg-[var(--button-hover-color)]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="bt-course-heading mb-1 flex items-baseline gap-1.5 text-[15px] leading-none">
                                  <span className="font-[660] text-[var(--heading-color)]">
                                    {course.subject} {course.courseNumber}
                                  </span>
                                  <span className="text-[13px] font-medium text-[var(--paragraph-color)]">
                                    {formatSectionBadge(course.number)}
                                  </span>
                                  {added && (
                                    <span className="ml-1 inline-flex items-center gap-0.5 rounded bg-[var(--blue-500-20)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--blue-500)]">
                                      <CheckIcon size={10} /> Added
                                    </span>
                                  )}
                                </div>
                                <p className="m-0 truncate text-[13px] text-[var(--description-color)]">
                                  {course.title}
                                </p>
                              </div>

                              <div
                                className="flex shrink-0 items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {letter && (
                                  <span
                                    className={`text-[13px] font-semibold ${getGradeColorClass(letter)}`}
                                  >
                                    {letter}
                                  </span>
                                )}
                                <div className="relative">
                                  <button
                                    type="button"
                                    aria-label={`More actions for ${course.subject} ${course.courseNumber}`}
                                    onClick={() =>
                                      setCardMenuId((p) =>
                                        p === course.id ? null : course.id
                                      )
                                    }
                                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                                  >
                                    <MoreHorizIcon size={15} />
                                  </button>
                                  {isMenu && (
                                    <div
                                      className="bt-anim-dropdown-down absolute right-0 top-[calc(100%+4px)] z-[40] min-w-[148px] rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1"
                                      style={{ boxShadow: "var(--menu-shadow)" }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCardMenuId(null);
                                          handleToggleCourse(course.id);
                                        }}
                                        className="w-full rounded-[4px] px-3 py-1.5 text-left text-[13px] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                                      >
                                        {added
                                          ? "Remove from schedule"
                                          : "Add to schedule"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCardMenuId(null);
                                          setDetailCourseId(course.id);
                                          setDetailTab("overview");
                                        }}
                                        className="w-full rounded-[4px] px-3 py-1.5 text-left text-[13px] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                                      >
                                        See details
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="mt-2.5 flex items-center gap-3 text-[12px] text-[var(--paragraph-color)]">
                              <span
                                className={`font-medium ${getEnrollmentColorClass(pct)}`}
                              >
                                {pct}% enrolled
                              </span>
                              <span>
                                {formatUnits(course.unitsMin, course.unitsMax)}
                              </span>
                              {course.ratingsCount > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <StarIcon size={12} />
                                  <span>{course.ratingsCount}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Right Main View: Weekly Schedule Grid OR Monthly Calendar Grid with directional slide */}
        <div className="relative flex-1 min-w-0 h-full overflow-hidden">
          <div
            key={mode}
            className={`h-full w-full ${
              mode === "calendar" ? "bt-anim-tab-right" : "bt-anim-tab-left"
            }`}
          >
            {mode === "schedule" ? (
              <WeeklyScheduleGrid
                schedule={schedule}
                onSelectCourseId={(cid) => {
                  setDetailCourseId(cid);
                  setDetailTab("overview");
                }}
              />
            ) : schedule ? (
              <MonthlyCalendarGrid schedule={schedule} />
            ) : null}
          </div>

          {/* Dimmed backdrop when Add Class sidebar is open (matches step_282_shot_1) */}
          {addClassOpen && (
            <div
              onClick={() => setAddClassOpen(false)}
              className="bt-anim-fade absolute inset-0 z-[15] bg-[var(--background-color)]/80 cursor-pointer"
            />
          )}
        </div>

        {/* 640px Right Slide-Over Course Detail Drawer ("See details", matches step_301_shot_1) */}
        {detailCourse && detailData && (
          <div
            className="bt-anim-fade fixed inset-0 z-[1150] flex justify-end bg-[var(--background-color)]/70"
            onClick={() => setDetailCourseId(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bt-anim-drawer-right relative flex h-full w-full max-w-[640px] flex-col border-l border-[var(--border-color)] bg-[var(--foreground-color)] shadow-2xl"
            >
              <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border-color)] px-5">
                <span className="text-[14px] font-medium text-[var(--paragraph-color)]">
                  Class Details
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={buildCourseUrl(detailCourse)}
                    className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-2.5 text-[12px] font-medium text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                  >
                    Open in Catalog
                  </Link>
                  <button
                    type="button"
                    aria-label="Close course details"
                    onClick={() => setDetailCourseId(null)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-hidden">
                <CourseDetail
                  course={detailCourse}
                  detail={detailData}
                  activeTab={detailTab}
                  bookmarked={bookmarkedIds.has(detailCourse.id)}
                  notifying={alertIds.has(detailCourse.id)}
                  inSchedule={Boolean(
                    schedule?.classes.some((c) => c.courseId === detailCourse.id)
                  )}
                  onChangeTab={setDetailTab}
                  onToggleBookmark={() => {
                    const res = toggleBookmarkId(detailCourse.id);
                    setBookmarkedIds(new Set(res.ids));
                    setToast(
                      res.bookmarked
                        ? `Bookmarked ${detailCourse.subject} ${detailCourse.courseNumber}`
                        : `Removed ${detailCourse.subject} ${detailCourse.courseNumber} from bookmarks`
                    );
                  }}
                  onToggleNotify={() => {
                    const res = toggleAlertId(detailCourse.id);
                    setAlertIds(new Set(res.ids));
                    setToast(
                      res.notifying
                        ? `Seat alerts enabled for ${detailCourse.subject} ${detailCourse.courseNumber}`
                        : `Seat alerts disabled for ${detailCourse.subject} ${detailCourse.courseNumber}`
                    );
                  }}
                  onToggleSchedule={() => handleToggleCourse(detailCourse.id)}
                  onCopyLink={() => setToast("Opened Berkeley Catalog")}
                  onRequireSignIn={(msg) => setToast(msg)}
                  onSuggestEdit={() => setToast("Edit suggestions require Berkeleytime account")}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Inline Rename Modal */}
      {renameOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
          onClick={() => setRenameOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bt-anim-jump-in w-full max-w-[440px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
            style={{ boxShadow: "var(--tooltip-shadow)" }}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-5 py-4">
              <h2 className="m-0 text-[16px] font-semibold text-[var(--heading-color)]">
                Rename schedule
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setRenameOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                <CloseIcon size={14} />
              </button>
            </div>
            <div className="px-5 py-5">
              <input
                type="text"
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRenameSubmit();
                }}
                className="h-9 w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setRenameOpen(false)}
                className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!renameValue.trim()}
                onClick={handleRenameSubmit}
                className="inline-flex h-8 items-center rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Feature Modals */}
      {addEventOpen && (
        <AddCustomEventModal
          onClose={() => setAddEventOpen(false)}
          onAdd={handleAddCustomEvent}
        />
      )}

      {generateOpen && (
        <GenerateModal
          onClose={() => setGenerateOpen(false)}
          onGenerate={(msg) => setToast(msg)}
        />
      )}

      {cloneOpen && schedule && (
        <CloneScheduleModal
          sourceName={schedule.name}
          onClose={() => setCloneOpen(false)}
          onConfirm={handleCloneConfirm}
        />
      )}

      {shareOpen && schedule && (
        <ShareScheduleModal
          scheduleId={schedule.id}
          onClose={() => setShareOpen(false)}
          onCopied={() => setToast("Copied schedule link to clipboard")}
        />
      )}

      {toast && (
        <div
          role="status"
          className="bt-anim-toast fixed right-5 bottom-5 z-[1300] rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-4 py-2.5 text-[13px] font-medium text-[var(--heading-color)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
