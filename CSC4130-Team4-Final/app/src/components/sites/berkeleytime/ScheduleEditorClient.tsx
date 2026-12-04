"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type {
  CatalogCourse,
  CatalogFilterState,
  DetailTab,
} from "@/lib/berkeleytime/types";
import {
  createDefaultSchedules,
  formatClassesAndUnits,
  generateScheduleIcs,
  getScheduleColorHex,
  getScheduleUnits,
  loadHistoryStack,
  loadPreviewTipSeen,
  loadReleasedSeats,
  loadSchedules,
  popScheduleHistory,
  pushScheduleHistory,
  releaseOneSeat,
  savePreviewTipSeen,
  saveSchedules,
  SCHEDULE_COLORS,
  subscribeScheduleSync,
  unreleaseOneSeat,
  type CustomScheduleEvent,
  type ScheduledClassEntry,
  type ScheduleHistorySnapshot,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import {
  computeTradeoffLine,
  detectScheduleConflicts,
  getSeatSummary,
  getSisWindow,
} from "@/lib/berkeleytime/plan-logic";
import {
  buildCourseUrl,
  DEFAULT_FILTERS,
  filterAndSortCourses,
  formatLocationName,
  formatMeetingTime,
  formatSectionBadge,
  formatUnits,
  getEnrollmentColorClass,
  getEnrollmentPercent,
  getGradeColorClass,
  getLetterGrade,
} from "@/lib/berkeleytime/format-utils";
import {
  CATALOG_INDEX as CATALOG_DATA,
  getCatalogCourseById,
  getCourseDetail,
  getCoursesForTerm,
  hasSiblingSectionsFast,
  isCourseDetailsLoaded,
  preloadCourseDetails,
  subscribeCourseDetailsLoaded,
} from "@/lib/berkeleytime/catalog-store";
import {
  loadAlertIds,
  loadBookmarkIds,
  subscribeAlertsSync,
  subscribeBookmarksSync,
  toggleAlertId,
  toggleBookmarkId,
} from "@/lib/berkeleytime/user-store";
import { WeeklyScheduleGrid } from "./WeeklyScheduleGrid";
import { useDialogFocus } from "./useDialogFocus";

const MonthlyCalendarGrid = dynamic(
  () => import("./MonthlyCalendarGrid").then((m) => m.MonthlyCalendarGrid),
  { ssr: false }
);
const FilterSidebar = dynamic(
  () => import("./FilterSidebar").then((m) => m.FilterSidebar),
  { ssr: false }
);
const CourseDetail = dynamic(
  () => import("./CourseDetail").then((m) => m.CourseDetail),
  { ssr: false }
);
const AlternativesDrawer = dynamic(
  () => import("./AlternativesDrawer").then((m) => m.AlternativesDrawer),
  { ssr: false }
);
const SisHandoffModal = dynamic(
  () => import("./SisHandoffModal").then((m) => m.SisHandoffModal),
  { ssr: false }
);
const TermSetupModal = dynamic(
  () => import("./TermSetupModal").then((m) => m.TermSetupModal),
  { ssr: false }
);
const AddCustomEventModal = dynamic(
  () => import("./ScheduleModals").then((m) => m.AddCustomEventModal),
  { ssr: false }
);
const CloneScheduleModal = dynamic(
  () => import("./ScheduleModals").then((m) => m.CloneScheduleModal),
  { ssr: false }
);
const GenerateModal = dynamic(
  () => import("./ScheduleModals").then((m) => m.GenerateModal),
  { ssr: false }
);
const ShareScheduleModal = dynamic(
  () => import("./ScheduleModals").then((m) => m.ShareScheduleModal),
  { ssr: false }
);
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
  InfoCircleIcon,
  LockIcon,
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
  const searchParams = useSearchParams();
  const [schedules, setSchedules] = useState<UserSchedule[]>(() =>
    createDefaultSchedules()
  );
  const [historyStack, setHistoryStack] = useState<ScheduleHistorySnapshot[]>([]);
  const [releasedSeats, setReleasedSeats] = useState<Record<string, number>>({});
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

  // PlanPlayground additive HMI states: Ghost Preview, Review Dialog, Alternatives Drawer, Setup, Ready for SIS
  const [pinnedPreviewCourseId, setPinnedPreviewCourseId] = useState<string | null>(null);
  const [hoveredPreviewCourse, setHoveredPreviewCourse] = useState<CatalogCourse | null>(null);
  const [reviewSectionCourse, setReviewSectionCourse] = useState<CatalogCourse | null>(null);
  const [alternativesTarget, setAlternativesTarget] = useState<CatalogCourse | null>(null);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [sisModalOpen, setSisModalOpen] = useState(false);
  const [previewTipSeen, setPreviewTipSeen] = useState(true);

  // Right 640px Course Detail Drawer ("See details")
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
  const [toast, setToast] = useState<{
    msg: string;
    undoable?: boolean;
    onUndoAction?: () => void;
  } | null>(null);
  const [toastPaused, setToastPaused] = useState(false);

  // Accessible dialog focus management (Verification Record §2.2 #3)
  const reviewDialogRef = useRef<HTMLDivElement>(null);
  const renameDialogRef = useRef<HTMLDivElement>(null);
  const detailDrawerRef = useRef<HTMLDivElement>(null);
  useDialogFocus(reviewDialogRef, { trapFocus: true, active: Boolean(reviewSectionCourse) });
  useDialogFocus(renameDialogRef, { trapFocus: true, active: renameOpen });
  useDialogFocus(detailDrawerRef, { trapFocus: true, active: Boolean(detailCourseId) });

  const showToast = (msg: string, undoable = false, onUndoAction?: () => void) => {
    setToast({ msg, undoable, onUndoAction });
  };

  const [detailsReady, setDetailsReady] = useState<boolean>(() => isCourseDetailsLoaded());

  useEffect(() => {
    if (detailsReady) return;
    return subscribeCourseDetailsLoaded(() => setDetailsReady(true));
  }, [detailsReady]);

  // Preload full course details when inspecting a course drawer or alternatives
  useEffect(() => {
    if ((detailCourseId || alternativesTarget) && !isCourseDetailsLoaded()) {
      void preloadCourseDetails();
    }
  }, [detailCourseId, alternativesTarget]);

  useEffect(() => {
    const sync = () => {
      setSchedules(loadSchedules());
      setHistoryStack(loadHistoryStack());
      setReleasedSeats(loadReleasedSeats());
      setPreviewTipSeen(loadPreviewTipSeen());
    };
    const syncBookmarks = () => setBookmarkedIds(new Set(loadBookmarkIds()));
    const syncAlerts = () => setAlertIds(new Set(loadAlertIds()));
    const timer = window.setTimeout(() => {
      sync();
      syncBookmarks();
      syncAlerts();
      if (searchParams.get("accepted") === "1") {
        showToast("Plan updated. Registration in CUHK-SZ SIS is still needed.", true);
      }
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
  }, [searchParams]);

  useEffect(() => {
    if (!toast || toastPaused) return;
    const ms = toast.undoable ? 10000 : 2800;
    const id = window.setTimeout(() => setToast(null), ms);
    return () => window.clearTimeout(id);
  }, [toast, toastPaused]);

  // Esc closes Review modal / pinned preview / drawers / modals cleanly (C22 / §2.2 #3)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (alternativesTarget || sisModalOpen || setupModalOpen) return; // handled by child dialog
      if (reviewSectionCourse) {
        e.preventDefault();
        setReviewSectionCourse(null);
      } else if (detailCourseId) {
        setDetailCourseId(null);
      } else if (renameOpen) {
        setRenameOpen(false);
      } else if (pinnedPreviewCourseId) {
        setPinnedPreviewCourseId(null);
      } else if (addFiltersOpen) {
        setAddFiltersOpen(false);
      } else if (addClassOpen) {
        setAddClassOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    alternativesTarget,
    sisModalOpen,
    setupModalOpen,
    reviewSectionCourse,
    detailCourseId,
    renameOpen,
    pinnedPreviewCourseId,
    addFiltersOpen,
    addClassOpen,
  ]);

  const schedule = useMemo(
    () => schedules.find((s) => s.id === scheduleId) ?? schedules[0] ?? null,
    [schedules, scheduleId]
  );

  const updateCurrentSchedule = (
    updater: (cur: UserSchedule) => UserSchedule,
    historyLabel?: string
  ) => {
    if (!schedule) return;
    if (historyLabel) {
      pushScheduleHistory(historyLabel, schedules);
    }
    const next = schedules.map((s) =>
      s.id === schedule.id
        ? { ...updater(s), updatedAt: new Date().toISOString() }
        : s
    );
    saveSchedules(next);
    setSchedules(next);
    setHistoryStack(loadHistoryStack());
  };

  const totalUnits = schedule ? getScheduleUnits(schedule) : 0;

  const effectiveAddFilters = useMemo<CatalogFilterState>(
    () => ({
      ...addFilters,
      semester: schedule?.semester ?? "Fall 2026",
    }),
    [addFilters, schedule?.semester]
  );

  const addCatalogCourses = useMemo(() => {
    if (!addClassOpen) return [];
    return filterAndSortCourses(
      CATALOG_DATA.courses,
      effectiveAddFilters,
      getCoursesForTerm(effectiveAddFilters.semester)
    );
  }, [addClassOpen, effectiveAddFilters]);

  const detailCourse: CatalogCourse | null = useMemo(
    () => (detailCourseId ? getCatalogCourseById(detailCourseId) ?? null : null),
    [detailCourseId]
  );
  const detailData = useMemo(
    () => (detailCourse ? getCourseDetail(detailCourse) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [detailCourse, detailsReady]
  );

  const pinnedPreviewCourse = useMemo(
    () =>
      pinnedPreviewCourseId
        ? getCatalogCourseById(pinnedPreviewCourseId) ?? null
        : null,
    [pinnedPreviewCourseId]
  );

  const activePreviewCourse = hoveredPreviewCourse ?? pinnedPreviewCourse;

  const pinnedPreviewConflicts = useMemo(
    () =>
      pinnedPreviewCourse && schedule
        ? detectScheduleConflicts(schedule, pinnedPreviewCourse, null, true)
        : [],
    [pinnedPreviewCourse, schedule]
  );
  const pinnedHasLockedConflict = pinnedPreviewConflicts.some((c) => c.isLocked);
  const pinnedSeats = useMemo(
    () =>
      pinnedPreviewCourse
        ? getSeatSummary(pinnedPreviewCourse, null, releasedSeats)
        : null,
    [pinnedPreviewCourse, releasedSeats]
  );

  const hasSiblingSections = hasSiblingSectionsFast;

  const handleAcceptCourseIntoPlan = (course: CatalogCourse) => {
    if (!schedule) return;
    const conflicts = detectScheduleConflicts(schedule, course, null, true);
    if (conflicts.some((c) => c.isLocked)) {
      setPinnedPreviewCourseId(course.id);
      showToast(conflicts[0].summary);
      return;
    }

    const palette: Array<(typeof SCHEDULE_COLORS)[number]["id"]> = [
      "green",
      "blue",
      "purple",
      "orange",
      "cyan",
      "pink",
    ];
    updateCurrentSchedule((cur) => {
      // Replace any existing section of the exact same course (subject + courseNumber)
      const filtered = cur.classes.filter((entry) => {
        const existing = getCatalogCourseById(entry.courseId);
        return !(
          existing &&
          existing.subject === course.subject &&
          existing.courseNumber === course.courseNumber
        );
      });
      const existingSame = cur.classes.find((entry) => {
        const existing = getCatalogCourseById(entry.courseId);
        return Boolean(
          existing &&
            existing.subject === course.subject &&
            existing.courseNumber === course.courseNumber
        );
      });
      const color = existingSame?.color ?? palette[filtered.length % palette.length];
      return {
        ...cur,
        classes: [
          ...filtered,
          { courseId: course.id, color, selectedSectionId: null },
        ],
      };
    }, `Added ${course.subject} ${course.courseNumber} ${formatSectionBadge(course.number)}`);

    setPinnedPreviewCourseId(null);
    setHoveredPreviewCourse(null);
    showToast(
      `Updated plan with ${course.subject} ${course.courseNumber} ${formatSectionBadge(course.number)} (planning only — register in SIS)`,
      true
    );
  };

  const handleSaveCourseAsNewOption = (course: CatalogCourse) => {
    if (!schedule) return;
    const filtered = schedule.classes.filter((entry) => {
      const existing = getCatalogCourseById(entry.courseId);
      return !(
        existing &&
        existing.subject === course.subject &&
        existing.courseNumber === course.courseNumber
      );
    });
    const optionCount = schedules.filter((s) => s.semester === schedule.semester).length;
    const newOption: UserSchedule = {
      id: `opt-${Date.now()}`,
      name: `Option ${optionCount} · ${course.subject} ${course.courseNumber} ${formatSectionBadge(course.number)}`,
      semester: schedule.semester,
      classes: [
        ...filtered.map((c) => ({ ...c })),
        { courseId: course.id, color: "green", selectedSectionId: null },
      ],
      events: schedule.events.map((e) => ({ ...e })),
      updatedAt: new Date().toISOString(),
    };
    const next = [...schedules, newOption];
    saveSchedules(next);
    setSchedules(next);
    showToast(`Saved "${newOption.name}" for Compare`);
  };

  const handleRequestUseSection = (course: CatalogCourse) => {
    if (!schedule) return;
    const conflicts = detectScheduleConflicts(schedule, course, null, true);
    if (conflicts.some((c) => c.isLocked)) {
      setPinnedPreviewCourseId(course.id);
      showToast(`${conflicts[0].summary} — open Find alternatives.`);
      return;
    }
    const seats = getSeatSummary(course, null, releasedSeats);
    if (seats.isFull) {
      setPinnedPreviewCourseId(course.id);
      showToast(`${seats.label} — open Find alternatives to check open sections or waitlist rules.`);
      return;
    }
    setReviewSectionCourse(course);
  };

  const handleToggleCourse = (courseId: string) => {
    if (!schedule) return;
    const exists = schedule.classes.find((c) => c.courseId === courseId);
    if (exists) {
      if (exists.locked) {
        showToast("Unlock this compulsory class first before removing it.");
        return;
      }
      const course = getCatalogCourseById(courseId);
      updateCurrentSchedule(
        (cur) => ({
          ...cur,
          classes: cur.classes.filter((c) => c.courseId !== courseId),
        }),
        `Removed ${course ? `${course.subject} ${course.courseNumber}` : "class"}`
      );
      showToast("Removed class from schedule", true);
      return;
    }

    const course = getCatalogCourseById(courseId);
    if (!course) return;
    handleRequestUseSection(course);
  };

  const handleUndo = () => {
    const restored = popScheduleHistory();
    if (restored) {
      setSchedules(loadSchedules());
      setHistoryStack(loadHistoryStack());
      showToast(`Change undone (${restored.label}). Previous plan restored.`);
    }
  };

  const handleSimulateSeatRelease = (courseId: string) => {
    const next = releaseOneSeat(courseId);
    setReleasedSeats(next);
    const c = getCatalogCourseById(courseId);
    const label = c ? `${c.subject} ${c.courseNumber} ${formatSectionBadge(c.number)}` : "section";
    showToast(
      `Simulated 1 dropped seat for ${label} (demo)`,
      true,
      () => {
        const reverted = unreleaseOneSeat(courseId);
        setReleasedSeats(reverted);
        showToast(`Undid simulated seat release for ${label}`);
      }
    );
  };

  const handleApplyTermSetup = (
    nextSemester: string,
    nextClasses: ScheduledClassEntry[]
  ) => {
    if (!schedule) return;
    updateCurrentSchedule(
      (cur) => ({
        ...cur,
        semester: nextSemester,
        classes: nextClasses,
      }),
      `Updated ${nextSemester} base classes`
    );
    setPinnedPreviewCourseId(null);
    setHoveredPreviewCourse(null);
    showToast(`Applied ${nextSemester} setup (${nextClasses.length} classes)`, true);
  };

  const handleDismissPreviewTip = () => {
    setPreviewTipSeen(true);
    savePreviewTipSeen(true);
  };

  const handleAddCustomEvent = (evt: CustomScheduleEvent) => {
    updateCurrentSchedule(
      (cur) => ({
        ...cur,
        events: [...cur.events, evt],
      }),
      `Added event "${evt.title}"`
    );
    showToast(`Added "${evt.title}"`, true);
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
    showToast(`Exported ${schedule.name.replace(/\s+/g, "_")}.ics`);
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
    showToast(`Cloned to "${newName}"`);
    router.push(`/schedules/${cloned.id}`);
  };

  const handleRenameSubmit = () => {
    const trimmed = renameValue.trim();
    if (!trimmed || !schedule) return;
    updateCurrentSchedule((cur) => ({ ...cur, name: trimmed }));
    setRenameOpen(false);
    showToast(`Renamed schedule to "${trimmed}"`);
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--background-color)]">
      {/* Preserved 56px Full-Viewport Editor Header */}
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

        {/* Center Mode Tabs (Schedule / Calendar) + subtle Planning Boundary Pill */}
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

        {/* Right Action Buttons: Preserved 5 (Generate, Compare, Clone, Export, Share) + Ready for SIS */}
        <div className="ml-auto flex items-center gap-1.5 pr-3 overflow-x-auto bt-no-scrollbar">
          <button
            type="button"
            onClick={() => setGenerateOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-2.5 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <ShuffleIcon size={14} />
            <span>Generate</span>
          </button>

          <Link
            href={`/schedules/${schedule?.id ?? scheduleId}/compare`}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-2.5 text-[13px] font-medium text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
          >
            <ColumnsIcon size={14} />
            <span>Compare</span>
          </Link>

          <button
            type="button"
            onClick={() => setCloneOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-2.5 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <CopyIcon size={14} />
            <span>Clone</span>
          </button>

          <button
            type="button"
            onClick={handleExportIcs}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-2.5 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <UploadIcon size={14} />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-2.5 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <ShareUploadIcon size={14} />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={() => setSisModalOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] bg-[var(--blue-500)] px-2.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
          >
            <span>Ready for SIS</span>
            <ArrowRightIcon size={13} />
          </button>
        </div>
      </header>

      {/* Main Editor Body */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Preserved Smoothly Collapsible 384px Left Sidebar */}
        <aside
          aria-hidden={sidebarCollapsed}
          className={`flex h-full shrink-0 flex-col bg-[var(--foreground-color)] overflow-hidden transition-[width,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            sidebarCollapsed
              ? "w-0 opacity-0 pointer-events-none border-r-0"
              : "w-[384px] opacity-100 border-r border-[var(--border-color)]"
          }`}
        >
          <div
            key={addClassOpen ? "add" : "list"}
            className="bt-anim-tab-fade flex h-full w-[384px] flex-col overflow-hidden"
          >
            {!addClassOpen ? (
              /* Default Schedule Sidebar */
              <div className="bt-thin-scrollbar flex h-full flex-col overflow-y-auto p-3 gap-3">
                {/* Context Bar */}
                <div className="flex items-center justify-between text-[13px] font-medium text-[var(--paragraph-color)]">
                  <div className="flex items-center gap-2">
                    <span>{schedule?.semester ?? "Fall 2026"}</span>
                    <button
                      type="button"
                      onClick={() => setSetupModalOpen(true)}
                      className="rounded border border-[var(--border-color)] px-2 py-0.5 text-[12px] font-medium text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                    >
                      Setup
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">
                      {formatClassesAndUnits(
                        schedule?.classes.length ?? 0,
                        totalUnits
                      )}
                    </span>
                    {historyStack.length > 0 && (
                      <button
                        type="button"
                        onClick={handleUndo}
                        title={`Restore: ${historyStack[0].label}`}
                        className="rounded border border-[var(--border-color)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--blue-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                      >
                        Restore
                      </button>
                    )}
                  </div>
                </div>

                {/* Preserved Two 48px Primary Blue Action Buttons */}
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
                      const course = getCatalogCourseById(entry.courseId);
                      if (!course) return null;
                      const detail = getCourseDetail(course);
                      const colorHex = getScheduleColorHex(entry.color);
                      const multiSec = hasSiblingSections(course);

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
                                className="bt-course-heading flex items-center gap-1.5 truncate text-left text-[15px] font-semibold text-[var(--heading-color)] hover:underline cursor-pointer"
                              >
                                <span className="truncate">
                                  {course.subject} {course.courseNumber}{" "}
                                  <span className="font-medium text-[var(--paragraph-color)]">
                                    {formatSectionBadge(course.number)}
                                  </span>
                                </span>
                                {entry.locked && (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--button-hover-color)] px-1.5 py-0.5 text-[12px] font-medium leading-none text-[var(--secondary-color)]">
                                    <LockIcon size={10} /> Locked
                                  </span>
                                )}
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

                                {/* Additive Lock / Unlock Compulsory Toggle */}
                                <button
                                  type="button"
                                  aria-label={
                                    entry.locked
                                      ? `Unlock ${course.subject} ${course.courseNumber}`
                                      : `Lock ${course.subject} ${course.courseNumber}`
                                  }
                                  aria-pressed={Boolean(entry.locked)}
                                  title={
                                    entry.locked
                                      ? "Locked compulsory class (click to unlock)"
                                      : "Lock class to prevent overlaps"
                                  }
                                  onClick={() => {
                                    updateCurrentSchedule((cur) => ({
                                      ...cur,
                                      classes: cur.classes.map((c) =>
                                        c.courseId === entry.courseId
                                          ? { ...c, locked: !c.locked }
                                          : c
                                      ),
                                    }));
                                    showToast(
                                      entry.locked
                                        ? `Unlocked ${course.subject} ${course.courseNumber}`
                                        : `Locked ${course.subject} ${course.courseNumber} as compulsory`
                                    );
                                  }}
                                  className={`inline-flex h-6 w-6 items-center justify-center rounded cursor-pointer ${
                                    entry.locked
                                      ? "bg-[var(--button-hover-color)] text-[var(--heading-color)]"
                                      : "text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                                  }`}
                                >
                                  <LockIcon size={13} />
                                </button>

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
                            <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px] text-[var(--paragraph-color)]">
                              <span className="truncate">
                                {formatMeetingTime(detail.primaryMeetings[0])} ·{" "}
                                {formatUnits(course.unitsMin, course.unitsMax)}
                              </span>
                              {multiSec && !entry.locked && (
                                <button
                                  type="button"
                                  onClick={() => setAlternativesTarget(course)}
                                  className="shrink-0 text-[12px] font-medium text-[var(--blue-500)] hover:underline cursor-pointer"
                                >
                                  Switch section
                                </button>
                              )}
                            </div>

                            {detail.sections.length > 0 && (
                              <select
                                aria-label={`Tutorial or lab for ${course.subject} ${course.courseNumber}`}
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
                                <option value="">Select tutorial / lab</option>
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
                              updateCurrentSchedule(
                                (cur) => ({
                                  ...cur,
                                  events: cur.events.filter((e) => e.id !== evt.id),
                                }),
                                `Removed "${evt.title}"`
                              )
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
              /* Add a course to this schedule Sidebar (with live Ghost Preview & pre-click conflict/seat badges) */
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
                      setPinnedPreviewCourseId(null);
                      setHoveredPreviewCourse(null);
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
                          placeholder={`Search ${schedule?.semester ?? "Fall 2026"} classes (e.g. CSC 3150)...`}
                          className="h-full w-full min-w-0 border-none bg-transparent text-[14px] text-[var(--heading-color)] outline-none focus-visible:outline-none placeholder:text-[var(--paragraph-color)]"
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
                            showToast(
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

                      <p className="m-0 text-[11px] text-[var(--label-color)]">
                        Hover to ghost-preview on your week · Click to preview or compare alternatives
                      </p>
                    </div>

                    <div className="bt-no-scrollbar flex-1 min-h-0 overflow-y-auto px-3 pb-6 flex flex-col gap-2.5">
                      {addCatalogCourses.map((course) => {
                        const added = Boolean(
                          schedule?.classes.some((c) => c.courseId === course.id)
                        );
                        const isPinned = pinnedPreviewCourseId === course.id;
                        const letter = getLetterGrade(course.allTimeAverageGrade);
                        const pct = getEnrollmentPercent(
                          course.enrolledCount,
                          course.maxEnroll
                        );
                        const seats = getSeatSummary(course, null, releasedSeats);
                        const conflicts = schedule
                          ? detectScheduleConflicts(schedule, course, null, true)
                          : [];
                        const firstConflict = conflicts[0] ?? null;
                        const isMenu = cardMenuId === course.id;

                        return (
                          <div
                            key={course.id}
                            role="button"
                            tabIndex={0}
                            onMouseEnter={() => {
                              if (!added) setHoveredPreviewCourse(course);
                            }}
                            onMouseLeave={() => setHoveredPreviewCourse(null)}
                            onClick={() => {
                              if (isPinned) {
                                setPinnedPreviewCourseId(null);
                              } else {
                                setPinnedPreviewCourseId(course.id);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setPinnedPreviewCourseId((prev) =>
                                  prev === course.id ? null : course.id
                                );
                              }
                            }}
                            className={`relative rounded-[8px] border p-3.5 text-left cursor-pointer transition-colors ${
                              isPinned
                                ? "border-[var(--blue-500)] border-dashed bg-[color-mix(in_srgb,var(--blue-500)_8%,var(--foreground-color))]"
                                : added
                                  ? "border-[var(--blue-500)] bg-[color-mix(in_srgb,var(--blue-500)_6%,var(--foreground-color))]"
                                  : "border-[var(--border-color)] bg-[var(--foreground-color)] hover:bg-[var(--button-hover-color)]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="bt-course-heading mb-1 flex flex-wrap items-baseline gap-1.5 text-[15px] leading-none">
                                  <span className="font-[660] text-[var(--heading-color)]">
                                    {course.subject} {course.courseNumber}
                                  </span>
                                  <span className="text-[13px] font-medium text-[var(--paragraph-color)]">
                                    {formatSectionBadge(course.number)}
                                  </span>
                                  {added && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-[var(--blue-500-20)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--blue-500)]">
                                      <CheckIcon size={10} /> In my plan
                                    </span>
                                  )}
                                  {isPinned && !added && (
                                    <span className="inline-flex items-center gap-0.5 rounded border border-dashed border-[var(--blue-500)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--blue-500)]">
                                      Preview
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
                                      className="bt-anim-dropdown-down absolute right-0 top-[calc(100%+4px)] z-[40] min-w-[164px] rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1"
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
                                          : "Use this section"}
                                      </button>
                                      {hasSiblingSections(course) && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setCardMenuId(null);
                                            setAlternativesTarget(course);
                                          }}
                                          className="w-full rounded-[4px] px-3 py-1.5 text-left text-[13px] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                                        >
                                          Find alternatives
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCardMenuId(null);
                                          handleSaveCourseAsNewOption(course);
                                        }}
                                        className="w-full rounded-[4px] px-3 py-1.5 text-left text-[13px] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                                      >
                                        Save as option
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

                            <div className="mt-1.5 text-[12px] text-[var(--paragraph-color)]">
                              {formatMeetingTime(course.meetings[0])}
                            </div>

                            {/* Pre-click Conflict & Seat Badges (C15 / C17) */}
                            {(firstConflict || seats.isFull || seats.isLowSeats) && !added && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {firstConflict && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[var(--red-500)]/50 bg-[var(--red-500)]/10 px-1.5 py-0.5 text-[11px] font-medium text-[var(--red-500)]">
                                    {firstConflict.isLocked && <LockIcon size={10} />}
                                    <span>
                                      Overlaps {firstConflict.conflictingCode} ({firstConflict.dayLabel})
                                    </span>
                                  </span>
                                )}
                                {seats.isFull && (
                                  <span className="inline-flex rounded bg-[var(--button-hover-color)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--paragraph-color)]">
                                    {seats.label}
                                  </span>
                                )}
                                {seats.isLowSeats && (
                                  <span className="inline-flex rounded bg-[var(--amber-500)]/15 px-1.5 py-0.5 text-[11px] font-medium text-[var(--amber-500)]">
                                    {seats.label}
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="mt-2 flex items-center gap-3 text-[12px] text-[var(--paragraph-color)]">
                              <span
                                className={`font-medium ${getEnrollmentColorClass(pct)}`}
                              >
                                {seats.isFull ? "Full" : `${seats.openSeats} open`} ({pct}%)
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

        {/* Right Main View: Preview Status Bar + Weekly Schedule Grid OR Monthly Calendar Grid */}
        <div className="relative flex flex-1 flex-col min-w-0 h-full overflow-hidden">
          {/* Slim Preview Status Bar when a section is pinned for preview (C03 / C12 / §2.2 #6) */}
          {pinnedPreviewCourse && schedule && (
            <div
              role="region"
              aria-label="Previewing section actions"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--blue-500)]/30 bg-[color-mix(in_srgb,var(--blue-500)_10%,var(--foreground-color))] px-4 py-2 text-[13px]"
            >
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-[var(--heading-color)]">
                  Previewing {pinnedPreviewCourse.subject} {pinnedPreviewCourse.courseNumber}{" "}
                  {formatSectionBadge(pinnedPreviewCourse.number)}
                </span>{" "}
                <span className="text-[var(--paragraph-color)]">· not in your plan</span>
                {pinnedHasLockedConflict && pinnedPreviewConflicts[0] && (
                  <div
                    id="pp-preview-disable-reason"
                    className="mt-0.5 text-[12px] font-medium text-[var(--red-500)]"
                  >
                    {pinnedPreviewConflicts[0].summary}. Choose an alternative section instead.
                  </div>
                )}
                {!pinnedHasLockedConflict && pinnedSeats?.isFull && (
                  <div
                    id="pp-preview-disable-reason"
                    className="mt-0.5 text-[12px] font-medium text-[var(--amber-500)]"
                  >
                    {pinnedSeats.label}. Open Find alternatives to view open sections or waitlist rules.
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {hasSiblingSections(pinnedPreviewCourse) && (
                  <button
                    type="button"
                    onClick={() => setAlternativesTarget(pinnedPreviewCourse)}
                    className={`inline-flex h-7 items-center rounded-[4px] px-2.5 text-[12px] font-medium cursor-pointer ${
                      pinnedHasLockedConflict || pinnedSeats?.isFull
                        ? "bg-[var(--blue-500)] text-white hover:bg-[var(--blue-hover)]"
                        : "border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)]"
                    }`}
                  >
                    Find alternative sections
                  </button>
                )}

                {!pinnedHasLockedConflict && (
                  <button
                    type="button"
                    onClick={() => handleSaveCourseAsNewOption(pinnedPreviewCourse)}
                    className="inline-flex h-7 items-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[12px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                  >
                    Save as option
                  </button>
                )}

                <button
                  type="button"
                  disabled={pinnedHasLockedConflict || Boolean(pinnedSeats?.isFull)}
                  aria-describedby={
                    pinnedHasLockedConflict || pinnedSeats?.isFull
                      ? "pp-preview-disable-reason"
                      : undefined
                  }
                  onClick={() => handleRequestUseSection(pinnedPreviewCourse)}
                  className="inline-flex h-7 items-center rounded-[4px] bg-[var(--blue-500)] px-2.5 text-[12px] font-medium text-white hover:bg-[var(--blue-hover)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  Use this section
                </button>

                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setPinnedPreviewCourseId(null)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                >
                  <CloseIcon size={12} />
                </button>
              </div>
            </div>
          )}

          {/* One-time First-Preview Coach-Mark (C26) */}
          {activePreviewCourse && !previewTipSeen && (
            <div
              role="note"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-4 py-2 text-[12px] text-[var(--secondary-color)]"
            >
              <div className="flex items-center gap-2">
                <InfoCircleIcon size={14} className="shrink-0 text-[var(--blue-500)]" />
                <span>
                  <strong>Tip:</strong> Dashed preview blocks do not change your plan. Click{" "}
                  <strong>Use this section</strong> to review before updating, or press{" "}
                  <code>Esc</code> to dismiss.
                </span>
              </div>
              <button
                type="button"
                onClick={handleDismissPreviewTip}
                className="inline-flex h-6 shrink-0 items-center rounded-[4px] border border-[var(--border-color)] px-2 text-[12px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                Got it
              </button>
            </div>
          )}

          <div
            key={mode}
            className={`flex-1 min-h-0 w-full ${
              mode === "calendar" ? "bt-anim-tab-right" : "bt-anim-tab-left"
            }`}
          >
            {mode === "schedule" ? (
              <WeeklyScheduleGrid
                schedule={schedule}
                previewCourse={activePreviewCourse}
                onSelectCourseId={(cid) => {
                  setDetailCourseId(cid);
                  setDetailTab("overview");
                }}
              />
            ) : schedule ? (
              <MonthlyCalendarGrid schedule={schedule} />
            ) : null}
          </div>

          {/* Alternatives & Swap Drawer (leaves left grid visible for live hover preview — C19) */}
          {alternativesTarget && schedule && (
            <AlternativesDrawer
              schedule={schedule}
              targetCourse={alternativesTarget}
              releasedSeats={releasedSeats}
              onHoverCourse={setHoveredPreviewCourse}
              onAcceptSection={handleAcceptCourseIntoPlan}
              onSaveAsOption={handleSaveCourseAsNewOption}
              onSimulateSeatRelease={handleSimulateSeatRelease}
              onClose={() => setAlternativesTarget(null)}
            />
          )}
        </div>

        {/* Preserved 640px Right Slide-Over Course Detail Drawer ("See details") */}
        {detailCourse && detailData && (
          <div
            className="bt-anim-fade fixed inset-0 z-[1150] flex justify-end bg-[var(--background-color)]/70"
            onClick={() => setDetailCourseId(null)}
          >
            <div
              ref={detailDrawerRef}
              tabIndex={-1}
              onClick={(e) => e.stopPropagation()}
              className="bt-anim-drawer-right relative flex h-full w-full max-w-[640px] flex-col border-l border-[var(--border-color)] bg-[var(--foreground-color)] shadow-2xl outline-none"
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
                    showToast(
                      res.bookmarked
                        ? `Bookmarked ${detailCourse.subject} ${detailCourse.courseNumber}`
                        : `Removed ${detailCourse.subject} ${detailCourse.courseNumber} from bookmarks`
                    );
                  }}
                  onToggleNotify={() => {
                    const res = toggleAlertId(detailCourse.id);
                    setAlertIds(new Set(res.ids));
                    showToast(
                      res.notifying
                        ? `Seat alerts enabled for ${detailCourse.subject} ${detailCourse.courseNumber}`
                        : `Seat alerts disabled for ${detailCourse.subject} ${detailCourse.courseNumber}`
                    );
                  }}
                  onToggleSchedule={() => handleToggleCourse(detailCourse.id)}
                  onCopyLink={() => showToast("Opened Simulated CUHK-SZ SIS")}
                  onRequireSignIn={(msg) => showToast(msg)}
                  onSuggestEdit={() =>
                    showToast("Course data feedback is simulated in this prototype")
                  }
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
            ref={renameDialogRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="bt-anim-jump-in w-full max-w-[440px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] outline-none"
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
          onGenerate={(msg) => showToast(msg)}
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
          onCopied={() => showToast("Copied schedule link to clipboard")}
        />
      )}

      {/* Review & Accept Dialog before updating plan from Preview (V4 Rules #1/#2 & C12) */}
      {reviewSectionCourse && schedule && (() => {
        const reviewDetail = getCourseDetail(reviewSectionCourse);
        const reviewSeats = getSeatSummary(reviewSectionCourse, reviewDetail, releasedSeats);
        const reviewTradeoff = computeTradeoffLine(schedule, reviewSectionCourse);
        const reviewSisWindow = getSisWindow(schedule.semester);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pp-review-section-title"
            className="bt-anim-fade fixed inset-0 z-[1250] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
            onClick={() => setReviewSectionCourse(null)}
          >
            <div
              ref={reviewDialogRef}
              tabIndex={-1}
              onClick={(e) => e.stopPropagation()}
              className="bt-anim-jump-in w-full max-w-[480px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] outline-none"
              style={{ boxShadow: "var(--tooltip-shadow)" }}
            >
              <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
                <div>
                  <h2
                    id="pp-review-section-title"
                    className="m-0 text-[16px] font-semibold text-[var(--heading-color)]"
                  >
                    Review {reviewSectionCourse.subject} {reviewSectionCourse.courseNumber}{" "}
                    {formatSectionBadge(reviewSectionCourse.number)}
                  </h2>
                  <p className="mt-1 mb-0 text-[13px] text-[var(--paragraph-color)]">
                    {reviewSectionCourse.title} · {schedule.name}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Back to preview"
                  onClick={() => setReviewSectionCourse(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                >
                  <CloseIcon size={14} />
                </button>
              </div>

              <div className="flex flex-col gap-3 px-5 py-4 text-[13px] text-[var(--secondary-color)]">
                <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] p-3.5 text-[12px] flex flex-col gap-1.5">
                  <div>
                    <strong className="text-[var(--heading-color)]">Meeting:</strong>{" "}
                    {formatMeetingTime(reviewDetail.primaryMeetings[0])} ·{" "}
                    {formatLocationName(reviewDetail.primaryMeetings[0]?.location)}
                  </div>
                  <div>
                    <strong className="text-[var(--heading-color)]">Time trade-off:</strong>{" "}
                    {reviewTradeoff.costLine}
                  </div>
                  <div>
                    <strong className="text-[var(--heading-color)]">Eligibility:</strong>{" "}
                    No overlap with locked classes · {reviewSeats.label}
                  </div>
                </div>

                {reviewSeats.isLowSeats && (
                  <div className="rounded-[6px] border border-[var(--amber-500)]/40 bg-[var(--amber-500)]/10 px-3 py-2.5 text-[12px] font-medium text-[var(--amber-500)]">
                    Only {reviewSeats.openSeats} seat{reviewSeats.openSeats === 1 ? "" : "s"} left
                    — register promptly when your SIS window opens ({reviewSisWindow.opens}).
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-[6px] border border-[var(--blue-500)]/30 bg-[var(--blue-500-20)]/35 px-3 py-2.5 text-[12px]">
                  <InfoCircleIcon size={15} className="mt-0.5 shrink-0 text-[var(--blue-500)]" />
                  <span>
                    This updates your planning timetable only (with 10 s Undo &amp; Restore). You
                    still need to register in CUHK-SZ SIS during{" "}
                    <strong>{reviewSisWindow.window}</strong> (sample).
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => {
                    handleSaveCourseAsNewOption(reviewSectionCourse);
                    setReviewSectionCourse(null);
                  }}
                  className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                >
                  Save as option
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewSectionCourse(null)}
                    className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                  >
                    Back (Esc)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = reviewSectionCourse;
                      setReviewSectionCourse(null);
                      handleAcceptCourseIntoPlan(target);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
                  >
                    <CheckIcon size={14} />
                    <span>Accept and update plan</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {setupModalOpen && schedule && (
        <TermSetupModal
          schedule={schedule}
          onApply={handleApplyTermSetup}
          onClose={() => setSetupModalOpen(false)}
        />
      )}

      {sisModalOpen && schedule && (
        <SisHandoffModal
          schedule={schedule}
          onClose={() => setSisModalOpen(false)}
          onNotify={(msg) => showToast(msg)}
        />
      )}

      {/* 10s Undo Toast (pauses on hover, aria-live polite — C08 / C30) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          onMouseEnter={() => setToastPaused(true)}
          onMouseLeave={() => setToastPaused(false)}
          className="bt-anim-toast fixed right-5 bottom-5 z-[1300] flex items-center gap-3 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-4 py-2.5 text-[13px] font-medium text-[var(--heading-color)] shadow-lg"
        >
          <span>{toast.msg}</span>
          {toast.undoable && (
            <button
              type="button"
              onClick={() => {
                if (toast.onUndoAction) {
                  toast.onUndoAction();
                } else {
                  handleUndo();
                }
              }}
              className="rounded-[4px] bg-[var(--blue-500)] px-2.5 py-1 text-[12px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
