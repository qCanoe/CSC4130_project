"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  getBlockUnits,
  getLabelColorHex,
  searchGradtrakCourses,
  type GradtrakBlock,
  type GradtrakBlockStatus,
  type GradtrakClass,
  type GradtrakCourseSuggestion,
  type GradtrakDisplayPrefs,
  type GradtrakLabel,
} from "@/lib/berkeleytime/gradtrak-store";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ListStatusIcon,
  MoreHorizIcon,
  PinIcon,
  PlusIcon,
  TrashIcon,
} from "./icons";

interface GradtrakSemesterBlockProps {
  block: GradtrakBlock;
  labels: GradtrakLabel[];
  display: GradtrakDisplayPrefs;
  courseSortOrder: "default" | "az" | "za";
  onAddCatalogClass: (blockId: string, course: GradtrakCourseSuggestion) => void;
  onOpenCreateCustomClass: (blockId: string, initialQuery?: string) => void;
  onEditClass: (blockId: string, cls: GradtrakClass) => void;
  onDeleteClass: (blockId: string, classId: string) => void;
  onSetStatus: (blockId: string, status: GradtrakBlockStatus) => void;
  onTogglePin: (blockId: string) => void;
  onToggleCollapse: (blockId: string) => void;
  onDeleteBlock: (blockId: string) => void;
}

const STATUS_OPTIONS: Array<{ value: GradtrakBlockStatus; dotClass: string }> = [
  { value: "Complete", dotClass: "bg-[var(--emerald-500)]" },
  { value: "In Progress", dotClass: "bg-[var(--amber-400)]" },
  { value: "Incomplete", dotClass: "bg-[#6b7280]" },
];

export function getStatusDotClass(status: GradtrakBlockStatus): string {
  if (status === "Complete") return "bg-[var(--emerald-500)]";
  if (status === "In Progress") return "bg-[var(--amber-400)]";
  return "bg-[#6b7280]";
}

export function GradtrakSemesterBlock({
  block,
  labels,
  display,
  courseSortOrder,
  onAddCatalogClass,
  onOpenCreateCustomClass,
  onEditClass,
  onDeleteClass,
  onSetStatus,
  onTogglePin,
  onToggleCollapse,
  onDeleteBlock,
}: GradtrakSemesterBlockProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusSubOpen, setStatusSubOpen] = useState(false);
  const [addingClass, setAddingClass] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalUnits = getBlockUnits(block);

  const suggestions = useMemo(
    () => (addingClass ? searchGradtrakCourses(searchQuery) : []),
    [addingClass, searchQuery]
  );

  const visibleClasses = useMemo(() => {
    const list = [...block.classes];
    if (courseSortOrder === "az") {
      list.sort((a, b) => a.courseCode.localeCompare(b.courseCode));
    } else if (courseSortOrder === "za") {
      list.sort((a, b) => b.courseCode.localeCompare(a.courseCode));
    }
    return list;
  }, [block.classes, courseSortOrder]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setStatusSubOpen(false);
      }
      if (addRef.current && !addRef.current.contains(e.target as Node)) {
        setAddingClass(false);
        setSearchQuery("");
      }
    }
    if (menuOpen || addingClass) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen, addingClass]);

  const handleOpenAdd = () => {
    setAddingClass(true);
    window.setTimeout(() => inputRef.current?.focus(), 10);
  };

  const handleSelectSuggestion = (course: GradtrakCourseSuggestion) => {
    onAddCatalogClass(block.id, course);
    setAddingClass(false);
    setSearchQuery("");
  };

  return (
    <div
      className={`relative shrink-0 self-start rounded-[8px] px-2 py-4 transition-colors ${
        display.layout === "grid" ? "w-full" : "w-[226px]"
      } ${
        block.collapsed
          ? "bg-[var(--semesterblock-color)]"
          : "bg-[var(--backdrop-color)]"
      }`}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-1 px-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleCollapse(block.id)}
            className="truncate text-[14px] font-medium text-[var(--heading-color)] hover:opacity-80 cursor-pointer"
          >
            {block.title}
          </button>
          <span className="shrink-0 rounded-[4px] bg-[var(--button-active-color)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--heading-color)] tabular-nums leading-none">
            {totalUnits}
          </span>
          <span
            title={`Status: ${block.status}`}
            className={`h-[7px] w-[7px] shrink-0 rounded-full ${getStatusDotClass(block.status)}`}
          />
          {block.pinned && (
            <PinIcon size={11} className="shrink-0 text-[var(--blue-500)]" />
          )}
        </div>

        {/* Right Controls: ... menu + collapse chevron */}
        <div className="relative flex shrink-0 items-center gap-1.5" ref={menuRef}>
          <button
            type="button"
            aria-label={`Options for ${block.title}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => {
              setMenuOpen((v) => !v);
              setStatusSubOpen(false);
            }}
            className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--paragraph-color)] hover:bg-[var(--button-active-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <MoreHorizIcon size={15} />
          </button>
          <button
            type="button"
            aria-label={block.collapsed ? `Expand ${block.title}` : `Collapse ${block.title}`}
            onClick={() => onToggleCollapse(block.id)}
            className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--paragraph-color)] hover:bg-[var(--button-active-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            {block.collapsed ? (
              <ChevronRightIcon size={14} />
            ) : (
              <ChevronDownIcon size={14} />
            )}
          </button>

          {/* Semester Context Menu matching step_399_shot_2 & step_405_shot_1 */}
          {menuOpen && (
            <div
              role="menu"
              className="bt-popover-enter absolute right-0 top-[calc(100%+4px)] z-40 w-[164px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1.5 shadow-[var(--menu-shadow)]"
            >
              {/* Status submenu trigger */}
              <div
                className="relative"
                onMouseEnter={() => setStatusSubOpen(true)}
                onMouseLeave={() => setStatusSubOpen(false)}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setStatusSubOpen((v) => !v)}
                  className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                >
                  <ListStatusIcon size={14} className="text-[var(--paragraph-color)]" />
                  <span className="flex-1">Status</span>
                  <ChevronRightIcon size={12} className="text-[var(--paragraph-color)]" />
                </button>

                {statusSubOpen && (
                  <div
                    role="menu"
                    className="bt-popover-enter absolute left-[calc(100%+4px)] top-0 z-50 w-[156px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1.5 shadow-[var(--menu-shadow)]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSetStatus(block.id, opt.value);
                          setMenuOpen(false);
                          setStatusSubOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`} />
                        <span className="flex-1">{opt.value}</span>
                        {block.status === opt.value && (
                          <CheckIcon size={13} className="text-[var(--blue-500)]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onTogglePin(block.id);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                <PinIcon size={14} className="text-[var(--paragraph-color)]" />
                <span>{block.pinned ? "Unpin" : "Pin"}</span>
              </button>

              {block.kind !== "misc" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onDeleteBlock(block.id);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-[var(--red-500)] hover:bg-[var(--red-500)]/10 cursor-pointer"
                >
                  <TrashIcon size={14} />
                  <span>Delete Column</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Body (Classes + Inline Add Class) */}
      {!block.collapsed && (
        <div className="mt-3 flex flex-col gap-2">
          {/* Course Cards */}
          {visibleClasses.map((cls) => {
            const clsLabels = labels.filter((l) => cls.labelIds.includes(l.id));
            return (
              <div
                key={cls.id}
                title={cls.title ? `${cls.courseCode} — ${cls.title}` : cls.courseCode}
                onClick={() => onEditClass(block.id, cls)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onEditClass(block.id, cls);
                  }
                }}
                className="group relative flex flex-col gap-1 rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-3.5 text-left transition-colors hover:border-[var(--blue-500)]/50 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-[13px] font-semibold text-[var(--heading-color)]">
                    {cls.courseCode}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${cls.courseCode}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteClass(block.id, cls.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--paragraph-color)] hover:bg-[var(--red-500)]/10 hover:text-[var(--red-500)] transition-opacity cursor-pointer"
                  >
                    <TrashIcon size={12} />
                  </button>
                </div>

                {/* Card Properties (exact live format: "4 Units • GRD" / "4 Units • PNP" + label pills) */}
                {(display.showUnits || display.showGrading) && (
                  <div className="flex items-center gap-1 text-[12px] text-[var(--paragraph-color)] tabular-nums">
                    {display.showUnits && (
                      <span>
                        {cls.units} {cls.units === 1 ? "Unit" : "Units"}
                      </span>
                    )}
                    {display.showUnits && display.showGrading && <span>•</span>}
                    {display.showGrading && (
                      <span>{cls.grading === "Graded" ? "GRD" : "PNP"}</span>
                    )}
                    {cls.credit === "Transfer" && (
                      <span className="ml-1 rounded bg-[var(--blue-500)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[var(--blue-500)]">
                        Transfer
                      </span>
                    )}
                  </div>
                )}

                {display.showLabels && clsLabels.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[11px]">
                    {clsLabels.map((lbl) => (
                      <span
                        key={lbl.id}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-[var(--heading-color)] border border-[var(--border-color)]"
                        style={{ backgroundColor: `${getLabelColorHex(lbl.color)}22` }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: getLabelColorHex(lbl.color) }}
                        />
                        <span>{lbl.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Inline "+ Add Class" Search Card + Autocomplete Popover matching step_399_shot_1 */}
          <div className="relative" ref={addRef}>
            {addingClass && (
              <div className="mb-1">
                <div className="flex min-h-[48px] items-center rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3.5 py-2.5 focus-within:border-[var(--blue-500)] focus-within:ring-2 focus-within:ring-[var(--blue-500-20)]">
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setAddingClass(false);
                        setSearchQuery("");
                      } else if (e.key === "Enter" && suggestions.length > 0) {
                        e.preventDefault();
                        handleSelectSuggestion(suggestions[0]);
                      }
                    }}
                    placeholder="Type a class ID / name..."
                    className="w-full bg-transparent text-[13px] text-[var(--heading-color)] placeholder:text-[var(--paragraph-color)] outline-none"
                  />
                </div>

                {/* Suggestion Popover */}
                <div className="bt-popover-enter absolute left-[35%] top-[calc(100%-36px)] z-40 mt-1 flex max-h-[288px] w-[216px] flex-col overflow-hidden rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] shadow-[var(--menu-shadow)]">
                  <div className="flex-1 overflow-y-auto py-1 bt-thin-scrollbar">
                    {searchQuery.trim().length > 0 && suggestions.length > 0 ? (
                      suggestions.map((course) => (
                        <button
                          key={course.code}
                          type="button"
                          onClick={() => handleSelectSuggestion(course)}
                          className="flex w-full flex-col px-3.5 py-2 text-left hover:bg-[var(--button-hover-color)] cursor-pointer"
                        >
                          <span className="text-[13px] font-medium text-[var(--heading-color)]">
                            {course.code}
                          </span>
                          <span className="truncate text-[11px] text-[var(--paragraph-color)]">
                            {course.title}
                          </span>
                        </button>
                      ))
                    ) : searchQuery.trim().length > 0 ? (
                      <div className="px-3.5 py-2.5 text-[12px] text-[var(--paragraph-color)]">
                        No catalog match found
                      </div>
                    ) : (
                      <div className="px-3.5 py-2 text-[12px] text-[var(--paragraph-color)]">
                        Try &ldquo;CSC 3150&rdquo;, &ldquo;DDA 3020&rdquo;, &ldquo;MAT 2040&rdquo;...
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const q = searchQuery;
                      setAddingClass(false);
                      setSearchQuery("");
                      onOpenCreateCustomClass(block.id, q);
                    }}
                    className="flex w-full shrink-0 items-center gap-1.5 border-t border-[var(--border-color)] bg-[var(--foreground-color)] px-3.5 py-2.5 text-left text-[13px] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                  >
                    <PlusIcon size={13} />
                    <span>Create custom class</span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenAdd}
              className="flex w-full items-center gap-1.5 rounded-[6px] px-2 py-1.5 text-[14px] text-[var(--paragraph-color)] hover:bg-[var(--button-active-color)]/70 hover:text-[var(--heading-color)] cursor-pointer transition-colors"
            >
              <PlusIcon size={14} />
              <span>Add Class</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
