"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BERKELEY_COLLEGES,
  BERKELEY_MAJORS,
  BERKELEY_MINORS,
  getLabelColorHex,
  LABEL_COLORS,
  type GradtrakClass,
  type GradtrakCreditType,
  type GradtrakGradingOption,
  type GradtrakLabel,
} from "@/lib/berkeleytime/gradtrak-store";
import type { CatalogCourse } from "@/lib/berkeleytime/types";
import { buildCourseUrl } from "@/lib/berkeleytime/utils";
import {
  findCatalogCourseUrlByCode,
} from "@/lib/berkeleytime/user-store";
import {
  BarcodeIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  DocumentIcon,
  HashIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "./icons";

/* ============================================================================
 * 1. Create / Edit Custom Class Right Slide-Over Drawer (400px, step_405_shot_2)
 * ========================================================================== */
interface CreateCustomClassDrawerProps {
  open: boolean;
  editingClass: GradtrakClass | null;
  initialQuery?: string;
  labels: GradtrakLabel[];
  onClose: () => void;
  onOpenLabelsModal: () => void;
  onSave: (cls: Omit<GradtrakClass, "id">, existingId?: string) => void;
  onDelete?: (classId: string) => void;
}

export function CreateCustomClassDrawer({
  open,
  editingClass,
  initialQuery = "",
  labels,
  onClose,
  onOpenLabelsModal,
  onSave,
  onDelete,
}: CreateCustomClassDrawerProps) {
  const [courseCode, setCourseCode] = useState(
    editingClass?.courseCode ?? initialQuery.toUpperCase()
  );
  const [title, setTitle] = useState(editingClass?.title ?? "");
  const [units, setUnits] = useState<string>(String(editingClass?.units ?? 0));
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>(
    editingClass?.labelIds ?? []
  );
  const [grading, setGrading] = useState<GradtrakGradingOption>(
    editingClass?.grading ?? "Graded"
  );
  const [credit, setCredit] = useState<GradtrakCreditType>(
    editingClass?.credit ?? "UC Berkeley"
  );
  const [tagsOpen, setTagsOpen] = useState(false);

  if (!open) return null;

  const toggleLabel = (id: string) => {
    setSelectedLabelIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = courseCode.trim() || "CUSTOM 101";
    const parsedUnits = Math.max(0, Math.min(20, Number(units) || 0));
    onSave(
      {
        courseCode: cleanedCode,
        title: title.trim(),
        units: parsedUnits,
        grading,
        credit,
        labelIds: selectedLabelIds,
        isCustom: editingClass?.isCustom ?? true,
        requirements: editingClass?.requirements ?? [],
      },
      editingClass?.id
    );
    onClose();
  };

  return (
    <div
      className="bt-anim-fade fixed inset-0 z-[1200] flex justify-end bg-black/45"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingClass ? "Edit Class" : "Create Custom Class"}
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-drawer-right flex h-full w-full max-w-[400px] flex-col border-l border-[var(--border-color)] bg-[var(--foreground-color)] shadow-[0_12px_40px_rgba(0,0,0,0.22)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-5 py-3.5">
          <span className="text-[14px] font-semibold text-[var(--heading-color)]">
            {editingClass ? "Edit Class" : "Create Custom Class"}
          </span>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <CloseIcon size={15} />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="flex flex-1 flex-col overflow-y-auto">
          {/* INFO */}
          <div className="border-b border-[var(--border-color)] px-5 py-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--paragraph-color)]">
              INFO
            </div>
            <div className="flex items-center gap-2.5 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-2 focus-within:border-[var(--blue-500)]">
              <BarcodeIcon size={15} className="shrink-0 text-[var(--paragraph-color)]" />
              <input
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="Add Class ID"
                className="w-full bg-transparent text-[14px] text-[var(--heading-color)] placeholder:text-[var(--paragraph-color)] outline-none"
              />
            </div>
            <div className="flex items-center gap-2.5 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-2 focus-within:border-[var(--blue-500)]">
              <DocumentIcon size={15} className="shrink-0 text-[var(--paragraph-color)]" />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add Class Title"
                className="w-full bg-transparent text-[14px] text-[var(--heading-color)] placeholder:text-[var(--paragraph-color)] outline-none"
              />
            </div>
          </div>

          {/* UNITS */}
          <div className="border-b border-[var(--border-color)] px-5 py-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--paragraph-color)]">
              UNITS
            </div>
            <div className="flex items-center gap-2.5 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-2 focus-within:border-[var(--blue-500)]">
              <HashIcon size={15} className="shrink-0 text-[var(--paragraph-color)]" />
              <input
                type="number"
                min={0}
                max={20}
                step={0.5}
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                className="w-full bg-transparent text-[14px] text-[var(--heading-color)] tabular-nums outline-none"
              />
            </div>
          </div>

          {/* COURSE TAGS */}
          <div className="border-b border-[var(--border-color)] px-5 py-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--paragraph-color)]">
              COURSE TAGS
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setTagsOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-2 text-[14px] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]/40 cursor-pointer"
              >
                <span className="truncate">
                  {selectedLabelIds.length > 0
                    ? labels
                        .filter((l) => selectedLabelIds.includes(l.id))
                        .map((l) => l.name)
                        .join(", ")
                    : "Select"}
                </span>
                <ChevronDownIcon size={14} className="shrink-0 text-[var(--paragraph-color)]" />
              </button>

              {tagsOpen && (
                <div className="bt-popover-enter mt-1.5 rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1.5 shadow-[var(--menu-shadow)]">
                  {labels.length === 0 ? (
                    <div className="px-2.5 py-2 text-[12px] text-[var(--paragraph-color)]">
                      No results found.
                    </div>
                  ) : (
                    labels.map((lbl) => {
                      const active = selectedLabelIds.includes(lbl.id);
                      return (
                        <button
                          key={lbl.id}
                          type="button"
                          onClick={() => toggleLabel(lbl.id)}
                          className="flex w-full items-center gap-2 rounded-[5px] px-2.5 py-1.5 text-left text-[13px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: getLabelColorHex(lbl.color) }}
                          />
                          <span className="flex-1 truncate">{lbl.name}</span>
                          {active && <CheckIcon size={13} className="text-[var(--blue-500)]" />}
                        </button>
                      );
                    })
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTagsOpen(false);
                      onOpenLabelsModal();
                    }}
                    className="mt-1 flex w-full items-center gap-1.5 border-t border-[var(--border-color)] px-2.5 pt-2 pb-1 text-left text-[12px] font-medium text-[var(--blue-500)] hover:underline cursor-pointer"
                  >
                    <PlusIcon size={12} />
                    <span>Create New Label</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* GRADING */}
          <div className="border-b border-[var(--border-color)] px-5 py-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--paragraph-color)]">
              GRADING
            </div>
            <div className="space-y-2">
              {(["Graded", "P/NP"] as const).map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-2.5 text-[14px] text-[var(--heading-color)] cursor-pointer"
                >
                  <input
                    type="radio"
                    name="gradtrak-grading"
                    checked={grading === opt}
                    onChange={() => setGrading(opt)}
                    className="h-4 w-4 accent-[var(--heading-color)] cursor-pointer"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>

          {/* CREDIT */}
          <div className="border-b border-[var(--border-color)] px-5 py-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--paragraph-color)]">
              CREDIT
            </div>
            <div className="space-y-2">
              {(["UC Berkeley", "Transfer"] as const).map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-2.5 text-[14px] text-[var(--heading-color)] cursor-pointer"
                >
                  <input
                    type="radio"
                    name="gradtrak-credit"
                    checked={credit === opt}
                    onChange={() => setCredit(opt)}
                    className="h-4 w-4 accent-[var(--heading-color)] cursor-pointer"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Cross-Tab Quick Links for Catalog Courses */}
          {editingClass && !editingClass.isCustom && (
            <div className="border-b border-[var(--border-color)] px-5 py-4 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--paragraph-color)]">
                EXPLORE COURSE
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={findCatalogCourseUrlByCode(editingClass.courseCode)}
                  onClick={onClose}
                  className="inline-flex h-7 items-center rounded-[5px] border border-[var(--border-color)] px-2.5 text-[12px] font-medium text-[var(--heading-color)] no-underline hover:bg-[var(--button-hover-color)]"
                >
                  Catalog
                </Link>
                <Link
                  href={`/grades?input=${encodeURIComponent(editingClass.courseCode)}`}
                  onClick={onClose}
                  className="inline-flex h-7 items-center rounded-[5px] border border-[var(--border-color)] px-2.5 text-[12px] font-medium text-[var(--heading-color)] no-underline hover:bg-[var(--button-hover-color)]"
                >
                  Grades
                </Link>
                <Link
                  href={`/enrollment?input=${encodeURIComponent(editingClass.courseCode)}`}
                  onClick={onClose}
                  className="inline-flex h-7 items-center rounded-[5px] border border-[var(--border-color)] px-2.5 text-[12px] font-medium text-[var(--heading-color)] no-underline hover:bg-[var(--button-hover-color)]"
                >
                  Enrollment
                </Link>
              </div>
            </div>
          )}

          {/* Footer CTA */}
          <div className="mt-auto space-y-2 px-5 py-4">
            <button
              type="submit"
              className="w-full rounded-[6px] bg-[var(--blue-500)] py-2.5 text-[14px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer transition-colors"
            >
              Confirm
            </button>
            {editingClass && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingClass.id);
                  onClose();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-[var(--red-500)]/30 py-2 text-[13px] font-medium text-[var(--red-500)] hover:bg-[var(--red-500)]/10 cursor-pointer transition-colors"
              >
                <TrashIcon size={13} />
                <span>Remove Class</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Edit Overview Modal (Major(s) / Minor(s) / College(s), step_387_shot_2)
 * ========================================================================== */
interface EditOverviewModalProps {
  open: boolean;
  majors: string[];
  minors: string[];
  colleges: string[];
  onClose: () => void;
  onSave: (next: { majors: string[]; minors: string[]; colleges: string[] }) => void;
}

type OverviewTab = "majors" | "minors" | "colleges";

export function EditOverviewModal({
  open,
  majors,
  minors,
  colleges,
  onClose,
  onSave,
}: EditOverviewModalProps) {
  const [tab, setTab] = useState<OverviewTab>("majors");
  const [draftMajors, setDraftMajors] = useState<string[]>(majors);
  const [draftMinors, setDraftMinors] = useState<string[]>(minors);
  const [draftColleges, setDraftColleges] = useState<string[]>(colleges);
  const [query, setQuery] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const pillRefs = useRef<Record<OverviewTab, HTMLButtonElement | null>>({
    majors: null,
    minors: null,
    colleges: null,
  });
  const [pillRect, setPillRect] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 4, width: 84, ready: false, animate: false });

  useEffect(() => {
    if (!open) return;
    const el = pillRefs.current[tab];
    if (!el) return;
    setPillRect((prev) => ({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
      animate: prev.ready,
    }));
  }, [tab, open]);

  const pool =
    tab === "majors"
      ? BERKELEY_MAJORS
      : tab === "minors"
      ? BERKELEY_MINORS
      : BERKELEY_COLLEGES;

  const activeList =
    tab === "majors"
      ? draftMajors
      : tab === "minors"
      ? draftMinors
      : draftColleges;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pool
      .filter((item) => !activeList.includes(item))
      .filter((item) => (!q ? true : item.toLowerCase().includes(q)))
      .slice(0, 10);
  }, [pool, activeList, query]);

  if (!open) return null;

  const placeholder =
    tab === "majors"
      ? "Search for a major..."
      : tab === "minors"
      ? "Search for a minor..."
      : "Search for a college...";

  const handleAdd = (val?: string) => {
    const toAdd = val ?? selectedCandidate ?? (matches.length === 1 ? matches[0] : null);
    if (!toAdd || activeList.includes(toAdd)) return;
    if (tab === "majors") setDraftMajors((prev) => [...prev, toAdd]);
    else if (tab === "minors") setDraftMinors((prev) => [...prev, toAdd]);
    else setDraftColleges((prev) => [...prev, toAdd]);
    setQuery("");
    setSelectedCandidate(null);
    setDropdownOpen(false);
  };

  const handleRemove = (val: string) => {
    if (tab === "majors") setDraftMajors((prev) => prev.filter((x) => x !== val));
    else if (tab === "minors") setDraftMinors((prev) => prev.filter((x) => x !== val));
    else setDraftColleges((prev) => prev.filter((x) => x !== val));
  };

  return (
    <div
      className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/85 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Overview"
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-modal-in flex min-h-[500px] w-[95vw] max-w-[1000px] flex-col rounded-[10px] border border-[var(--border-color)] bg-[var(--foreground-color)] shadow-[0_12px_36px_rgba(0,0,0,0.14)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
          <h2 className="text-[18px] font-semibold text-[var(--heading-color)]">Overview</h2>
          <button
            type="button"
            aria-label="Close Overview modal"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <CloseIcon size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-6 py-5">
          {/* Segmented Pill Tabs with smoothly sliding active thumb */}
          <div
            role="tablist"
            className="relative inline-flex items-center rounded-full bg-[var(--backdrop-color)] p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[var(--foreground-color)] shadow-sm"
              style={{
                width: `${pillRect.width}px`,
                transform: `translate3d(${pillRect.left}px, 0, 0)`,
                opacity: pillRect.ready ? 1 : 0,
                transition: pillRect.animate
                  ? "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1)"
                  : "none",
              }}
            />
            {(
              [
                { id: "majors", label: "Major(s)" },
                { id: "minors", label: "Minor(s)" },
                { id: "colleges", label: "College(s)" },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    pillRefs.current[item.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTab(item.id);
                    setQuery("");
                    setSelectedCandidate(null);
                    setDropdownOpen(false);
                  }}
                  className={`relative z-[1] rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                    active
                      ? "text-[var(--heading-color)]"
                      : "text-[var(--paragraph-color)] hover:text-[var(--heading-color)]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Search Input + Add Button */}
          <div className="relative mt-5 flex items-center gap-2.5">
            <div className="relative flex-1">
              <div className="flex h-[40px] items-center gap-2.5 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 focus-within:border-[var(--blue-500)] focus-within:ring-2 focus-within:ring-[var(--blue-500-20)]">
                <SearchIcon size={15} className="shrink-0 text-[var(--paragraph-color)]" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedCandidate(null);
                    setDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && matches.length > 0) {
                      e.preventDefault();
                      handleAdd(selectedCandidate ?? matches[0]);
                    } else if (e.key === "Escape") {
                      setDropdownOpen(false);
                    }
                  }}
                  placeholder={placeholder}
                  className="w-full bg-transparent text-[14px] text-[var(--heading-color)] placeholder:text-[var(--paragraph-color)] outline-none"
                />
              </div>

              {/* Autocomplete Dropdown matching step_426_shot_1 */}
              {dropdownOpen && query.trim().length > 0 && (
                <div className="bt-popover-enter absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-[240px] overflow-y-auto rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] py-1.5 shadow-[var(--menu-shadow)]">
                  {matches.length > 0 ? (
                    matches.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setQuery(option);
                          setSelectedCandidate(option);
                          setDropdownOpen(false);
                        }}
                        className="flex w-full items-center px-4 py-2.5 text-left text-[14px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                      >
                        {option}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-2.5 text-[13px] text-[var(--paragraph-color)]">
                      No matches found
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!selectedCandidate && !(query.trim().length > 0 && matches.length === 1)}
              onClick={() => handleAdd()}
              className="h-[40px] rounded-[6px] bg-[var(--backdrop-color)] px-5 text-[14px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-active-color)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              Add
            </button>
          </div>

          {/* Selected Chips List */}
          <div className="mt-4 space-y-2">
            {activeList.length === 0 ? (
              <div className="rounded-[6px] border border-dashed border-[var(--border-color)] px-4 py-4 text-[13px] text-[var(--paragraph-color)]">
                No {tab} added yet.
              </div>
            ) : (
              activeList.map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between rounded-[6px] bg-[var(--backdrop-color)] px-4 py-2.5 text-[14px] text-[var(--heading-color)]"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() => handleRemove(item)}
                    className="flex h-6 w-6 items-center justify-center rounded text-[var(--paragraph-color)] hover:bg-[var(--button-active-color)] hover:text-[var(--heading-color)] cursor-pointer"
                  >
                    <CloseIcon size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-color)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-4 py-2 text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                majors: draftMajors,
                minors: draftMinors,
                colleges: draftColleges,
              });
              onClose();
            }}
            className="rounded-[6px] bg-[var(--blue-500)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Labels Modal (max-width 400px, 22-color palette, step_399_shot_3)
 * ========================================================================== */
interface LabelsModalProps {
  open: boolean;
  labels: GradtrakLabel[];
  onClose: () => void;
  onSave: (nextLabels: GradtrakLabel[]) => void;
}

export function LabelsModal({ open, labels, onClose, onSave }: LabelsModalProps) {
  const [draft, setDraft] = useState<GradtrakLabel[]>(labels);
  const [color, setColor] = useState<string>("gray");
  const [name, setName] = useState("");
  const [colorPickerOpen, setColorPickerOpen] = useState(false);

  if (!open) return null;

  const selectedColorObj =
    LABEL_COLORS.find((c) => c.id === color) ?? LABEL_COLORS[1];

  const handleAddRow = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setDraft((prev) => [
      ...prev,
      { id: `lbl-${Date.now()}-${prev.length}`, name: trimmed, color },
    ]);
    setName("");
  };

  return (
    <div
      className="bt-anim-fade fixed inset-0 z-[1250] flex items-center justify-center bg-[var(--background-color)]/85 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Labels"
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-modal-in w-full max-w-[400px] rounded-[10px] border border-[var(--border-color)] bg-[var(--foreground-color)] shadow-[0_12px_36px_rgba(0,0,0,0.14)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-5 py-4">
          <h2 className="text-[17px] font-semibold text-[var(--heading-color)]">Labels</h2>
          <button
            type="button"
            aria-label="Close Labels modal"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3">
          {/* Add New Label Row */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setColorPickerOpen((v) => !v)}
                className="flex h-9 w-[108px] items-center gap-2 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[13px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: selectedColorObj.hex }}
                />
                <span className="truncate">{selectedColorObj.label}</span>
              </button>

              {colorPickerOpen && (
                <div className="bt-popover-enter absolute left-0 top-[calc(100%+4px)] z-30 max-h-[210px] w-[144px] overflow-y-auto rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 shadow-[var(--menu-shadow)]">
                  {LABEL_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setColor(c.id);
                        setColorPickerOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-[5px] px-2.5 py-1.5 text-left text-[12px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddRow();
                }
              }}
              placeholder="Enter label's name..."
              className="h-9 flex-1 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[13px] text-[var(--heading-color)] placeholder:text-[var(--paragraph-color)] outline-none focus:border-[var(--blue-500)]"
            />

            <button
              type="button"
              aria-label="Add label"
              onClick={handleAddRow}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
            >
              <PlusIcon size={15} />
            </button>
          </div>

          {/* Existing Labels */}
          {draft.length > 0 && (
            <div className="max-h-[180px] space-y-1.5 overflow-y-auto pt-1">
              {draft.map((lbl) => (
                <div
                  key={lbl.id}
                  className="flex items-center justify-between rounded-[6px] bg-[var(--backdrop-color)] px-3 py-2 text-[13px] text-[var(--heading-color)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: getLabelColorHex(lbl.color) }}
                    />
                    <span>{lbl.name}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete ${lbl.name}`}
                    onClick={() =>
                      setDraft((prev) => prev.filter((item) => item.id !== lbl.id))
                    }
                    className="text-[var(--paragraph-color)] hover:text-[var(--red-500)] cursor-pointer"
                  >
                    <CloseIcon size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const trimmed = name.trim();
              const finalLabels = trimmed
                ? [...draft, { id: `lbl-${Date.now()}`, name: trimmed, color }]
                : draft;
              onSave(finalLabels);
              onClose();
            }}
            className="rounded-[6px] bg-[var(--blue-500)] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. Bookmarks Right Drawer (matching step_370_shot_5)
 * ========================================================================== */
interface BookmarksDrawerProps {
  open: boolean;
  bookmarkedCourses: CatalogCourse[];
  onClose: () => void;
  onAddBookmarkedCourse: (course: CatalogCourse) => void;
}

export function BookmarksDrawer({
  open,
  bookmarkedCourses,
  onClose,
  onAddBookmarkedCourse,
}: BookmarksDrawerProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="Bookmarks Drawer"
      className="bt-anim-drawer-right flex h-full w-[320px] shrink-0 flex-col border-l border-[var(--border-color)] bg-[var(--backdrop-color)]"
    >
      {/* Header */}
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-5">
        <h2 className="text-[17px] font-semibold text-[var(--heading-color)]">Bookmarks</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-1 text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
        >
          Close
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 bt-thin-scrollbar">
        <div className="overflow-hidden rounded-[12px] border border-[var(--border-color)] bg-[var(--foreground-color)]">
          {/* Preview strip matching step_370_shot_5 */}
          <div className="min-h-[120px] bg-[var(--backdrop-color)]/60 p-3">
            {bookmarkedCourses.length > 0 && (
              <div className="space-y-1.5">
                {bookmarkedCourses.map((course) => (
                  <div
                    key={course.id}
                    className="flex items-center justify-between gap-2 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 py-2"
                  >
                    <Link
                      href={buildCourseUrl(course)}
                      className="min-w-0 flex-1 no-underline group"
                    >
                      <div className="truncate text-[12px] font-semibold text-[var(--heading-color)] group-hover:text-[var(--blue-500)] group-hover:underline">
                        {course.subject} {course.courseNumber}
                      </div>
                      <div className="truncate text-[11px] text-[var(--paragraph-color)]">
                        {course.title}
                      </div>
                    </Link>
                    <button
                      type="button"
                      title="Add to first semester"
                      onClick={() => onAddBookmarkedCourse(course)}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[var(--blue-500)]/10 text-[var(--blue-500)] hover:bg-[var(--blue-500)] hover:text-white cursor-pointer"
                    >
                      <PlusIcon size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-[var(--border-color)] px-4 py-3.5">
            <div className="text-[14px] font-semibold text-[var(--heading-color)]">
              All Saved
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--paragraph-color)]">
              {bookmarkedCourses.length === 0
                ? "No class added"
                : `${bookmarkedCourses.length} ${
                    bookmarkedCourses.length === 1 ? "class" : "classes"
                  } saved`}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
