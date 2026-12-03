"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import type { CatalogCourse } from "@/lib/berkeleytime/types";
import {
  loadBookmarkedCourses,
  subscribeBookmarksSync,
} from "@/lib/berkeleytime/user-store";
import {
  createDefaultGradtrakPlan,
  getBlockChronologyValue,
  getLabelColorHex,
  loadGradtrakPlan,
  saveGradtrakPlan,
  subscribeGradtrakSync,
  type GradtrakBlock,
  type GradtrakBlockStatus,
  type GradtrakClass,
  type GradtrakCourseSuggestion,
  type GradtrakLabel,
  type GradtrakPlanState,
  type GradtrakTermSeason,
} from "@/lib/berkeleytime/gradtrak-store";
import { GradtrakSidebar } from "./GradtrakSidebar";
import { GradtrakSemesterBlock } from "./GradtrakSemesterBlock";

const BookmarksDrawer = dynamic(
  () => import("./GradtrakDrawersAndModals").then((m) => m.BookmarksDrawer),
  { ssr: false }
);
const CreateCustomClassDrawer = dynamic(
  () =>
    import("./GradtrakDrawersAndModals").then((m) => m.CreateCustomClassDrawer),
  { ssr: false }
);
const EditOverviewModal = dynamic(
  () => import("./GradtrakDrawersAndModals").then((m) => m.EditOverviewModal),
  { ssr: false }
);
const LabelsModal = dynamic(
  () => import("./GradtrakDrawersAndModals").then((m) => m.LabelsModal),
  { ssr: false }
);
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  BookmarkIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ColumnsLayoutIcon,
  EditPencilIcon,
  EyeIcon,
  EyeOffIcon,
  FilterIcon,
  GridLayoutIcon,
  PlusIcon,
  SortLinesIcon,
} from "./icons";

type ToolbarPopover = "filter" | "sort" | "add" | "display" | null;
type AddBlockSub = "menu" | "semester" | "custom";

const SEMESTERS_LIST: GradtrakTermSeason[] = ["Fall", "Spring", "Summer"];
const YEARS_LIST = Array.from({ length: 12 }, (_, i) => 2020 + i);

export function GradtrakDashboardClient() {
  const searchParams = useSearchParams();
  const [bookmarkedCourses, setBookmarkedCourses] = useState<CatalogCourse[]>([]);

  // Plan state (initialized deterministically for SSR, synced with localStorage on mount)
  const [plan, setPlan] = useState<GradtrakPlanState>(() =>
    createDefaultGradtrakPlan()
  );
  const planRef = useRef<GradtrakPlanState>(plan);

  // UI chrome states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<ToolbarPopover>(null);
  const [addSub, setAddSub] = useState<AddBlockSub>("menu");
  const [displaySub, setDisplaySub] = useState<"main" | "cardProps">("main");

  // Filter & Sort states
  const [statusFilters, setStatusFilters] = useState<GradtrakBlockStatus[]>([]);
  const [sortTarget, setSortTarget] = useState<"semester" | "course">("semester");
  const [semesterOrder, setSemesterOrder] = useState<"oldest" | "newest">("oldest");
  const [courseOrder, setCourseOrder] = useState<"default" | "az" | "za">("default");

  // Add Semester / Custom Block form state
  const [newSemSeason, setNewSemSeason] = useState<GradtrakTermSeason>("Fall");
  const [newSemYear, setNewSemYear] = useState<number>(2026);
  const [customBlockName, setCustomBlockName] = useState("");

  // Modals & Drawers
  const [editOverviewOpen, setEditOverviewOpen] = useState(false);
  const [labelsModalOpen, setLabelsModalOpen] = useState(false);
  const [classDrawerState, setClassDrawerState] = useState<{
    open: boolean;
    blockId: string;
    editingClass: GradtrakClass | null;
    initialQuery?: string;
  }>({ open: false, blockId: "", editingClass: null });
  const [toast, setToast] = useState<string | null>(null);

  const toolbarRef = useRef<HTMLDivElement>(null);

  // Keep planRef synchronized
  useEffect(() => {
    planRef.current = plan;
  }, [plan]);

  // Sync GradTrak plan & shared bookmarks with localStorage
  useEffect(() => {
    const syncPlan = () => {
      const loaded = loadGradtrakPlan();
      planRef.current = loaded;
      setPlan(loaded);
    };
    const syncBookmarks = () => {
      setBookmarkedCourses(loadBookmarkedCourses());
    };
    const t = window.setTimeout(() => {
      syncPlan();
      syncBookmarks();
      if (searchParams.get("bookmarks") === "1") {
        setBookmarksOpen(true);
      }
    }, 0);
    const unsubPlan = subscribeGradtrakSync(syncPlan);
    const unsubBookmarks = subscribeBookmarksSync(syncBookmarks);
    return () => {
      window.clearTimeout(t);
      unsubPlan();
      unsubBookmarks();
    };
  }, [searchParams]);

  // Outside click closes toolbar popovers
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
        setAddSub("menu");
        setDisplaySub("main");
      }
    }
    if (openPopover) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [openPopover]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const commitPlan = (updater: (prev: GradtrakPlanState) => GradtrakPlanState) => {
    const next = updater(planRef.current);
    planRef.current = next;
    setPlan(next);
    saveGradtrakPlan(next);
  };

  // Status counts for Filter popover
  const statusCounts = useMemo(() => {
    const counts: Record<GradtrakBlockStatus, number> = {
      Complete: 0,
      "In Progress": 0,
      Incomplete: 0,
    };
    for (const b of plan.blocks) {
      counts[b.status] += 1;
    }
    return counts;
  }, [plan.blocks]);

  // Visible sorted & filtered blocks
  const visibleBlocks = useMemo(() => {
    let list = [...plan.blocks];
    if (statusFilters.length > 0) {
      list = list.filter((b) => statusFilters.includes(b.status));
    }
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.kind === "misc" && b.kind !== "misc") return -1;
      if (b.kind === "misc" && a.kind !== "misc") return 1;
      const diff = getBlockChronologyValue(a) - getBlockChronologyValue(b);
      return semesterOrder === "oldest" ? diff : -diff;
    });
    return list;
  }, [plan.blocks, statusFilters, semesterOrder]);

  const toggleStatusFilter = (status: GradtrakBlockStatus) => {
    setStatusFilters((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const handleAddSemesterBlock = () => {
    const title = `${newSemSeason} ${newSemYear}`;
    if (plan.blocks.some((b) => b.title.toLowerCase() === title.toLowerCase())) {
      setToast(`${title} already exists`);
      return;
    }
    const newBlock: GradtrakBlock = {
      id: `${newSemSeason.toLowerCase()}-${newSemYear}-${Date.now()}`,
      title,
      kind: "semester",
      semester: newSemSeason,
      year: newSemYear,
      status: "Incomplete",
      pinned: false,
      collapsed: false,
      classes: [],
    };
    commitPlan((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }));
    setOpenPopover(null);
    setAddSub("menu");
    setToast(`Added ${title}`);
  };

  const handleAddCustomBlock = () => {
    const trimmed = customBlockName.trim();
    if (!trimmed) return;
    const newBlock: GradtrakBlock = {
      id: `custom-${Date.now()}`,
      title: trimmed,
      kind: "custom",
      status: "Incomplete",
      pinned: false,
      collapsed: false,
      classes: [],
    };
    commitPlan((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }));
    setCustomBlockName("");
    setOpenPopover(null);
    setAddSub("menu");
    setToast(`Created block "${trimmed}"`);
  };

  const handleAddCatalogClass = (blockId: string, course: GradtrakCourseSuggestion) => {
    const newCls: GradtrakClass = {
      id: `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      courseCode: course.code,
      title: course.title,
      units: course.units,
      grading: "Graded",
      credit: "CUHK-SZ",
      labelIds: [],
      isCustom: false,
      requirements: course.requirements,
    };
    commitPlan((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, classes: [...b.classes, newCls] } : b
      ),
    }));
    setToast(`Added ${course.code}`);
  };

  const handleSaveClassFromDrawer = (
    clsData: Omit<GradtrakClass, "id">,
    existingId?: string
  ) => {
    const { blockId } = classDrawerState;
    commitPlan((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => {
        if (b.id !== blockId) return b;
        if (existingId) {
          return {
            ...b,
            classes: b.classes.map((c) =>
              c.id === existingId ? { ...clsData, id: existingId } : c
            ),
          };
        }
        return {
          ...b,
          classes: [
            ...b.classes,
            {
              ...clsData,
              id: `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            },
          ],
        };
      }),
    }));
    setToast(existingId ? `Updated ${clsData.courseCode}` : `Added ${clsData.courseCode}`);
  };

  const handleDeleteClass = (blockId: string, classId: string) => {
    commitPlan((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId
          ? { ...b, classes: b.classes.filter((c) => c.id !== classId) }
          : b
      ),
    }));
  };

  const handleSetBlockStatus = (blockId: string, status: GradtrakBlockStatus) => {
    commitPlan((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === blockId ? { ...b, status } : b)),
    }));
  };

  const handleTogglePin = (blockId: string) => {
    commitPlan((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, pinned: !b.pinned } : b
      ),
    }));
  };

  const handleToggleBlockCollapse = (blockId: string) => {
    commitPlan((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, collapsed: !b.collapsed } : b
      ),
    }));
  };

  const handleDeleteBlock = (blockId: string) => {
    commitPlan((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== blockId),
    }));
    setToast("Deleted column");
  };

  const handleToggleManualRequirement = (reqId: string) => {
    commitPlan((prev) => ({
      ...prev,
      manualFulfilled: {
        ...prev.manualFulfilled,
        [reqId]: !prev.manualFulfilled[reqId],
      },
    }));
  };

  const handleSaveOverview = (next: {
    majors: string[];
    minors: string[];
    colleges: string[];
  }) => {
    commitPlan((prev) => ({
      ...prev,
      majors: next.majors,
      minors: next.minors,
      colleges: next.colleges,
    }));
    setToast("Updated degree overview");
  };

  const handleSaveLabels = (nextLabels: GradtrakLabel[]) => {
    commitPlan((prev) => ({
      ...prev,
      labels: nextLabels,
    }));
    setToast("Saved labels");
  };

  const handleAddBookmarkedCourse = (course: CatalogCourse) => {
    const targetBlock =
      plan.blocks.find((b) => b.kind === "semester") ?? plan.blocks[0];
    if (!targetBlock) return;
    handleAddCatalogClass(targetBlock.id, {
      code: `${course.subject} ${course.courseNumber}`,
      subject: course.subject,
      courseNumber: course.courseNumber,
      title: course.title,
      units: course.unitsMax || course.unitsMin || 4,
      requirements: course.requirements ?? [],
    });
  };

  return (
    <div className="flex min-h-0 flex-1 w-full flex-col overflow-hidden bg-[var(--background-color)] text-[var(--heading-color)]">
      {/* Full-bleed Split Workspace (No Footer, matching live GradTrak) */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left GradTrak Requirements Sidebar (400px / 60px collapsed) */}
        <GradtrakSidebar
          plan={plan}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          onToggleManualRequirement={handleToggleManualRequirement}
        />

        {/* Main Semesters Board (Hidden on <=600px while sidebar is expanded, matching live) */}
        <main
          className={`min-w-0 flex-1 flex-col overflow-hidden bg-[var(--background-color)] ${
            sidebarCollapsed ? "flex" : "hidden sm:flex"
          }`}
        >
          {/* Semesters Header + 6 Toolbar Controls */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-4 pt-5 pb-0 sm:px-8 sm:pt-8">
            <h1 className="text-[28px] font-semibold tracking-[-0.025em] leading-[1.2] text-[var(--heading-color)]">
              Semesters
            </h1>

            <div className="relative flex flex-wrap items-center gap-2 sm:gap-2.5" ref={toolbarRef}>
              {/* 1. Filter Button (32x32) */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Filter semesters by status"
                  aria-expanded={openPopover === "filter"}
                  onClick={() =>
                    setOpenPopover((p) => (p === "filter" ? null : "filter"))
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-color)] transition-colors cursor-pointer ${
                    openPopover === "filter" || statusFilters.length > 0
                      ? "bg-[var(--button-active-color)] text-[var(--heading-color)]"
                      : "bg-[var(--button-color)] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)]"
                  }`}
                >
                  <FilterIcon size={15} />
                </button>

                {openPopover === "filter" && (
                  <div className="bt-popover-enter absolute right-0 top-[calc(100%+6px)] z-40 w-[184px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-3 shadow-[var(--menu-shadow)]">
                    <div className="mb-2 text-[12px] font-medium text-[var(--paragraph-color)]">
                      Status
                    </div>
                    <div className="space-y-2">
                      {(
                        [
                          { status: "Complete", label: "Completed" },
                          { status: "In Progress", label: "In Progress" },
                          { status: "Incomplete", label: "Incomplete" },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.status}
                          className="flex items-center justify-between text-[13px] text-[var(--heading-color)] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={statusFilters.includes(opt.status)}
                              onChange={() => toggleStatusFilter(opt.status)}
                              className="h-3.5 w-3.5 rounded accent-[var(--blue-500)] cursor-pointer"
                            />
                            <span>{opt.label}</span>
                          </span>
                          <span className="text-[12px] text-[var(--paragraph-color)] tabular-nums">
                            ({statusCounts[opt.status]})
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Sort / Reorder Button (32x32) */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Sort courses or semesters"
                  aria-expanded={openPopover === "sort"}
                  onClick={() =>
                    setOpenPopover((p) => (p === "sort" ? null : "sort"))
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-color)] transition-colors cursor-pointer ${
                    openPopover === "sort"
                      ? "bg-[var(--heading-color)] text-[var(--foreground-color)]"
                      : "bg-[var(--button-color)] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)]"
                  }`}
                >
                  <SortLinesIcon size={15} />
                </button>

                {openPopover === "sort" && (
                  <div className="bt-popover-enter absolute right-0 top-[calc(100%+6px)] z-40 w-[184px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-2.5 shadow-[var(--menu-shadow)]">
                    <div className="mb-2 px-1 text-[12px] font-medium text-[var(--paragraph-color)]">
                      Sort By
                    </div>
                    <div className="space-y-1.5 px-1 pb-2.5 border-b border-[var(--border-color)]">
                      {(
                        [
                          { id: "course", label: "Course" },
                          { id: "semester", label: "Semester" },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.id}
                          className="flex items-center gap-2 text-[13px] text-[var(--heading-color)] cursor-pointer"
                        >
                          <input
                            type="radio"
                            name="gradtrak-sort-target"
                            checked={sortTarget === item.id}
                            onChange={() => setSortTarget(item.id)}
                            className="h-3.5 w-3.5 accent-[var(--blue-500)] cursor-pointer"
                          />
                          <span
                            className={
                              sortTarget === item.id
                                ? "font-medium text-[var(--heading-color)]"
                                : "text-[var(--paragraph-color)]"
                            }
                          >
                            {item.label}
                          </span>
                        </label>
                      ))}
                    </div>

                    <div className="mt-2 space-y-1">
                      {sortTarget === "semester" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setSemesterOrder("oldest")}
                            className={`flex w-full items-center gap-2 rounded-[5px] px-2 py-1.5 text-[13px] cursor-pointer ${
                              semesterOrder === "oldest"
                                ? "bg-[var(--button-active-color)] font-medium text-[var(--heading-color)]"
                                : "text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                            }`}
                          >
                            <ArrowUpIcon size={13} />
                            <span>Oldest First</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSemesterOrder("newest")}
                            className={`flex w-full items-center gap-2 rounded-[5px] px-2 py-1.5 text-[13px] cursor-pointer ${
                              semesterOrder === "newest"
                                ? "bg-[var(--button-active-color)] font-medium text-[var(--heading-color)]"
                                : "text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                            }`}
                          >
                            <ArrowDownIcon size={13} />
                            <span>Newest First</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setCourseOrder("az")}
                            className={`flex w-full items-center gap-2 rounded-[5px] px-2 py-1.5 text-[13px] cursor-pointer ${
                              courseOrder === "az"
                                ? "bg-[var(--button-active-color)] font-medium text-[var(--heading-color)]"
                                : "text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                            }`}
                          >
                            <ArrowUpIcon size={13} />
                            <span>A to Z</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCourseOrder("za")}
                            className={`flex w-full items-center gap-2 rounded-[5px] px-2 py-1.5 text-[13px] cursor-pointer ${
                              courseOrder === "za"
                                ? "bg-[var(--button-active-color)] font-medium text-[var(--heading-color)]"
                                : "text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                            }`}
                          >
                            <ArrowDownIcon size={13} />
                            <span>Z to A</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Add Block (+) Button (32x32) */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Add semester or custom block"
                  aria-expanded={openPopover === "add"}
                  onClick={() => {
                    setOpenPopover((p) => (p === "add" ? null : "add"));
                    setAddSub("menu");
                  }}
                  className={`flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-color)] transition-colors cursor-pointer ${
                    openPopover === "add"
                      ? "bg-[var(--button-active-color)] text-[var(--heading-color)]"
                      : "bg-[var(--button-color)] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)]"
                  }`}
                >
                  <PlusIcon size={15} />
                </button>

                {openPopover === "add" && (
                  <div className="bt-popover-enter absolute right-0 top-[calc(100%+6px)] z-40 w-[264px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] shadow-[var(--menu-shadow)]">
                    {addSub === "menu" && (
                      <div className="divide-y divide-[var(--border-color)]">
                        <button
                          type="button"
                          onClick={() => setAddSub("semester")}
                          className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] rounded-t-[8px] cursor-pointer"
                        >
                          <span>New Semester Block</span>
                          <ChevronRightIcon size={14} className="text-[var(--paragraph-color)]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddSub("custom")}
                          className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] rounded-b-[8px] cursor-pointer"
                        >
                          <span>Create Custom Block</span>
                          <ChevronRightIcon size={14} className="text-[var(--paragraph-color)]" />
                        </button>
                      </div>
                    )}

                    {addSub === "semester" && (
                      <div className="p-3.5 space-y-3">
                        <button
                          type="button"
                          onClick={() => setAddSub("menu")}
                          className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--paragraph-color)] hover:text-[var(--heading-color)] cursor-pointer"
                        >
                          <ArrowLeftIcon size={12} />
                          <span>New Semester Block</span>
                        </button>

                        <div className="space-y-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-[var(--paragraph-color)]">
                              Select a semester
                            </label>
                            <select
                              value={newSemSeason}
                              onChange={(e) =>
                                setNewSemSeason(e.target.value as GradtrakTermSeason)
                              }
                              className="h-9 w-full rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[13px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
                            >
                              {SEMESTERS_LIST.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-[var(--paragraph-color)]">
                              Select a year
                            </label>
                            <select
                              value={newSemYear}
                              onChange={(e) => setNewSemYear(Number(e.target.value))}
                              className="h-9 w-full rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[13px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
                            >
                              {YEARS_LIST.map((y) => (
                                <option key={y} value={y}>
                                  {y}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleAddSemesterBlock}
                          className="w-full rounded-[6px] bg-[var(--blue-500)] py-2 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
                        >
                          Add Semester
                        </button>
                      </div>
                    )}

                    {addSub === "custom" && (
                      <div className="p-3.5 space-y-3">
                        <button
                          type="button"
                          onClick={() => setAddSub("menu")}
                          className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--paragraph-color)] hover:text-[var(--heading-color)] cursor-pointer"
                        >
                          <ArrowLeftIcon size={12} />
                          <span>Create Custom Block</span>
                        </button>

                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[var(--paragraph-color)]">
                            Custom Block Name
                          </label>
                          <input
                            type="text"
                            value={customBlockName}
                            onChange={(e) => setCustomBlockName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleAddCustomBlock();
                            }}
                            placeholder="e.g. AP / Transfer Credits"
                            className="h-9 w-full rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[13px] text-[var(--heading-color)] placeholder:text-[var(--paragraph-color)] outline-none focus:border-[var(--blue-500)]"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={!customBlockName.trim()}
                          onClick={handleAddCustomBlock}
                          className="w-full rounded-[6px] bg-[var(--blue-500)] py-2 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] disabled:opacity-50 cursor-pointer"
                        >
                          Add Block
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 4. Display Dropdown Button */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={openPopover === "display"}
                  onClick={() => {
                    setOpenPopover((p) => (p === "display" ? null : "display"));
                    setDisplaySub("main");
                  }}
                  className={`flex h-8 items-center gap-2 rounded-[6px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--heading-color)] transition-colors cursor-pointer ${
                    openPopover === "display"
                      ? "bg-[var(--button-active-color)]"
                      : "bg-[var(--button-color)] hover:bg-[var(--button-hover-color)]"
                  }`}
                >
                  <span>Display</span>
                  <ChevronDownIcon size={13} className="text-[var(--paragraph-color)]" />
                </button>

                {openPopover === "display" && (
                  <div className="bt-popover-enter absolute right-0 top-[calc(100%+6px)] z-40 w-[318px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] shadow-[var(--menu-shadow)]">
                    {displaySub === "main" ? (
                      <div className="divide-y divide-[var(--border-color)]">
                        {/* Layouts Section */}
                        <div className="p-4">
                          <div className="mb-3 text-[13px] font-medium text-[var(--heading-color)]">
                            Layouts
                          </div>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              aria-label="Columns layout"
                              onClick={() =>
                                commitPlan((prev) => ({
                                  ...prev,
                                  display: { ...prev.display, layout: "columns" },
                                }))
                              }
                              className={`flex h-[40px] w-[60px] items-center justify-center rounded-[6px] cursor-pointer transition-colors ${
                                plan.display.layout === "columns"
                                  ? "border-2 border-[var(--blue-500)] bg-[var(--backdrop-color)] text-[var(--paragraph-color)]"
                                  : "border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                              }`}
                            >
                              <ColumnsLayoutIcon size={24} />
                            </button>
                            <button
                              type="button"
                              aria-label="Grid layout"
                              onClick={() =>
                                commitPlan((prev) => ({
                                  ...prev,
                                  display: { ...prev.display, layout: "grid" },
                                }))
                              }
                              className={`flex h-[40px] w-[60px] items-center justify-center rounded-[6px] cursor-pointer transition-colors ${
                                plan.display.layout === "grid"
                                  ? "border-2 border-[var(--blue-500)] bg-[var(--backdrop-color)] text-[var(--paragraph-color)]"
                                  : "border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                              }`}
                            >
                              <GridLayoutIcon size={24} />
                            </button>
                          </div>
                        </div>

                        {/* Card Properties Submenu Trigger */}
                        <button
                          type="button"
                          onClick={() => setDisplaySub("cardProps")}
                          className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                        >
                          <span>Card Properties</span>
                          <ChevronRightIcon size={14} className="text-[var(--paragraph-color)]" />
                        </button>

                        {/* Labels Section */}
                        <div className="p-4">
                          <div className="mb-2.5 text-[13px] font-medium text-[var(--heading-color)]">
                            Labels
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {plan.labels.map((lbl) => (
                              <span
                                key={lbl.id}
                                className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--border-color)] bg-[var(--backdrop-color)] px-2 py-1 text-[12px] text-[var(--heading-color)]"
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: getLabelColorHex(lbl.color) }}
                                />
                                <span>{lbl.name}</span>
                              </span>
                            ))}
                            <button
                              type="button"
                              aria-label="Manage labels"
                              onClick={() => {
                                setOpenPopover(null);
                                setLabelsModalOpen(true);
                              }}
                              className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                            >
                              <PlusIcon size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Card Properties Submenu */
                      <div className="p-3 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => setDisplaySub("main")}
                          className="mb-2 flex items-center gap-1.5 px-1 text-[12px] font-medium text-[var(--paragraph-color)] hover:text-[var(--heading-color)] cursor-pointer"
                        >
                          <ArrowLeftIcon size={12} />
                          <span>Card Properties</span>
                        </button>
                        {(
                          [
                            { key: "showUnits", label: "Units" },
                            { key: "showGrading", label: "Grading Option" },
                            { key: "showLabels", label: "Labels" },
                          ] as const
                        ).map((prop) => {
                          const enabled = plan.display[prop.key];
                          return (
                            <button
                              key={prop.key}
                              type="button"
                              onClick={() =>
                                commitPlan((prev) => ({
                                  ...prev,
                                  display: {
                                    ...prev.display,
                                    [prop.key]: !prev.display[prop.key],
                                  },
                                }))
                              }
                              className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                            >
                              <span>{prop.label}</span>
                              <span
                                className={
                                  enabled
                                    ? "text-[var(--heading-color)]"
                                    : "text-[var(--paragraph-color)] opacity-50"
                                }
                              >
                                {enabled ? <EyeIcon size={15} /> : <EyeOffIcon size={15} />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 5. Bookmarks Button (Hidden while Bookmarks drawer is open, matching step_370_shot_5) */}
              {!bookmarksOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover(null);
                    setBookmarksOpen(true);
                  }}
                  className="flex h-8 items-center gap-2 rounded-[6px] border border-[var(--border-color)] bg-[var(--button-color)] px-3 text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] transition-colors cursor-pointer"
                >
                  <BookmarkIcon size={14} className="text-[var(--paragraph-color)]" />
                  <span>Bookmarks</span>
                </button>
              )}

              {/* 6. Edit Primary Blue Button */}
              <button
                type="button"
                onClick={() => {
                  setOpenPopover(null);
                  setEditOverviewOpen(true);
                }}
                className="flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] transition-colors cursor-pointer"
              >
                <EditPencilIcon size={13} />
                <span>Edit</span>
              </button>
            </div>
          </div>

          {/* Semesters Scrollable Board */}
          <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-8 bt-thin-scrollbar">
            {visibleBlocks.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-[10px] border border-dashed border-[var(--border-color)] text-center">
                <p className="text-[14px] font-medium text-[var(--heading-color)]">
                  No semesters match your current filter.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilters([])}
                  className="mt-2 text-[13px] font-medium text-[var(--blue-500)] hover:underline cursor-pointer"
                >
                  Clear status filters
                </button>
              </div>
            ) : plan.display.layout === "columns" ? (
              <div className="flex min-w-max items-start gap-3 pb-6">
                {visibleBlocks.map((block) => (
                  <GradtrakSemesterBlock
                    key={block.id}
                    block={block}
                    labels={plan.labels}
                    display={plan.display}
                    courseSortOrder={courseOrder}
                    onAddCatalogClass={handleAddCatalogClass}
                    onOpenCreateCustomClass={(blockId, initialQuery) =>
                      setClassDrawerState({
                        open: true,
                        blockId,
                        editingClass: null,
                        initialQuery,
                      })
                    }
                    onEditClass={(blockId, cls) =>
                      setClassDrawerState({
                        open: true,
                        blockId,
                        editingClass: cls,
                      })
                    }
                    onDeleteClass={handleDeleteClass}
                    onSetStatus={handleSetBlockStatus}
                    onTogglePin={handleTogglePin}
                    onToggleCollapse={handleToggleBlockCollapse}
                    onDeleteBlock={handleDeleteBlock}
                  />
                ))}
              </div>
            ) : (
              /* 2-Column Grid Layout matching live [data-layout="grid"] */
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 pb-6">
                {visibleBlocks.map((block) => (
                  <GradtrakSemesterBlock
                    key={block.id}
                    block={block}
                    labels={plan.labels}
                    display={plan.display}
                    courseSortOrder={courseOrder}
                    onAddCatalogClass={handleAddCatalogClass}
                    onOpenCreateCustomClass={(blockId, initialQuery) =>
                      setClassDrawerState({
                        open: true,
                        blockId,
                        editingClass: null,
                        initialQuery,
                      })
                    }
                    onEditClass={(blockId, cls) =>
                      setClassDrawerState({
                        open: true,
                        blockId,
                        editingClass: cls,
                      })
                    }
                    onDeleteClass={handleDeleteClass}
                    onSetStatus={handleSetBlockStatus}
                    onTogglePin={handleTogglePin}
                    onToggleCollapse={handleToggleBlockCollapse}
                    onDeleteBlock={handleDeleteBlock}
                  />
                ))}
              </div>
            )}
          </div>
        </main>

        {/* Right Bookmarks Drawer */}
        <BookmarksDrawer
          open={bookmarksOpen}
          bookmarkedCourses={bookmarkedCourses}
          onClose={() => setBookmarksOpen(false)}
          onAddBookmarkedCourse={handleAddBookmarkedCourse}
        />
      </div>

      {/* Create / Edit Custom Class Slide-Over Drawer (remount keyed for clean form state) */}
      {classDrawerState.open && (
        <CreateCustomClassDrawer
          key={`${classDrawerState.blockId}-${classDrawerState.editingClass?.id ?? "new"}-${classDrawerState.initialQuery ?? ""}`}
          open={classDrawerState.open}
          editingClass={classDrawerState.editingClass}
          initialQuery={classDrawerState.initialQuery}
          labels={plan.labels}
          onClose={() =>
            setClassDrawerState({ open: false, blockId: "", editingClass: null })
          }
          onOpenLabelsModal={() => setLabelsModalOpen(true)}
          onSave={handleSaveClassFromDrawer}
          onDelete={(classId) => handleDeleteClass(classDrawerState.blockId, classId)}
        />
      )}

      {/* Edit Overview Modal */}
      {editOverviewOpen && (
        <EditOverviewModal
          key={`${plan.majors.join(",")}-${plan.minors.join(",")}-${plan.colleges.join(",")}`}
          open={editOverviewOpen}
          majors={plan.majors}
          minors={plan.minors}
          colleges={plan.colleges}
          onClose={() => setEditOverviewOpen(false)}
          onSave={handleSaveOverview}
        />
      )}

      {/* Labels Modal */}
      {labelsModalOpen && (
        <LabelsModal
          key={plan.labels.map((l) => l.id).join(",")}
          open={labelsModalOpen}
          labels={plan.labels}
          onClose={() => setLabelsModalOpen(false)}
          onSave={handleSaveLabels}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="bt-popover-enter fixed bottom-5 left-1/2 z-[1400] -translate-x-1/2 rounded-[8px] bg-[var(--heading-color)] px-4 py-2 text-[13px] font-medium text-[var(--foreground-color)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
