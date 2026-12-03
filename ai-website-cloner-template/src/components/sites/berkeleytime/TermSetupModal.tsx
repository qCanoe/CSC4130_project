"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  getBaseClassesForTerm,
  type ScheduledClassEntry,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import { getSisWindow } from "@/lib/berkeleytime/plan-logic";
import {
  formatMeetingTime,
  formatSectionBadge,
} from "@/lib/berkeleytime/format-utils";
import {
  getCatalogCourseById,
  getCourseDetail,
} from "@/lib/berkeleytime/catalog-store";
import { CheckIcon, CloseIcon, InfoCircleIcon, LockIcon } from "./icons";
import { useDialogFocus } from "./useDialogFocus";

interface TermSetupModalProps {
  schedule: UserSchedule;
  onApply: (nextSemester: string, nextClasses: ScheduledClassEntry[]) => void;
  onClose: () => void;
}

const AVAILABLE_TERMS = ["Fall 2026", "Spring 2027"] as const;

export function TermSetupModal({
  schedule,
  onApply,
  onClose,
}: TermSetupModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, { trapFocus: true });

  const initialTerm = AVAILABLE_TERMS.includes(
    schedule.semester as (typeof AVAILABLE_TERMS)[number]
  )
    ? schedule.semester
    : "Fall 2026";

  const [selectedTerm, setSelectedTerm] = useState<string>(initialTerm);

  const buildInitialSelection = (term: string, currentSchedule: UserSchedule) => {
    const baseEntries = getBaseClassesForTerm(term);
    const sameTerm = currentSchedule.semester === term;
    const included = new Set<string>();
    const locked = new Set<string>();

    for (const base of baseEntries) {
      if (sameTerm) {
        const existing = currentSchedule.classes.find(
          (c) => c.courseId === base.courseId
        );
        if (existing) {
          included.add(base.courseId);
          if (existing.locked) locked.add(base.courseId);
        }
      } else {
        included.add(base.courseId);
        if (base.locked) locked.add(base.courseId);
      }
    }
    return { included, locked };
  };

  const [selection, setSelection] = useState<{
    included: Set<string>;
    locked: Set<string>;
  }>(() => buildInitialSelection(initialTerm, schedule));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const baseEntries = useMemo(
    () => getBaseClassesForTerm(selectedTerm),
    [selectedTerm]
  );

  const baseRows = useMemo(
    () =>
      baseEntries
        .map((entry) => {
          const course = getCatalogCourseById(entry.courseId);
          if (!course) return null;
          const detail = getCourseDetail(course);
          return { entry, course, detail };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [baseEntries]
  );

  const sisWindow = getSisWindow(selectedTerm);

  const handleTermChange = (term: string) => {
    setSelectedTerm(term);
    setSelection(buildInitialSelection(term, schedule));
  };

  const handleToggleInclude = (courseId: string) => {
    setSelection((prev) => {
      const nextIncluded = new Set(prev.included);
      const nextLocked = new Set(prev.locked);
      if (nextIncluded.has(courseId)) {
        nextIncluded.delete(courseId);
        nextLocked.delete(courseId);
      } else {
        nextIncluded.add(courseId);
      }
      return { included: nextIncluded, locked: nextLocked };
    });
  };

  const handleToggleLock = (courseId: string) => {
    setSelection((prev) => {
      const nextIncluded = new Set(prev.included);
      const nextLocked = new Set(prev.locked);
      nextIncluded.add(courseId);
      if (nextLocked.has(courseId)) {
        nextLocked.delete(courseId);
      } else {
        nextLocked.add(courseId);
      }
      return { included: nextIncluded, locked: nextLocked };
    });
  };

  const handleResetDefaults = () => {
    const defaults = getBaseClassesForTerm(selectedTerm);
    setSelection({
      included: new Set(defaults.map((d) => d.courseId)),
      locked: new Set(defaults.filter((d) => d.locked).map((d) => d.courseId)),
    });
  };

  const handleApply = () => {
    const baseIdSet = new Set(baseEntries.map((b) => b.courseId));
    // Preserve any non-base planned courses if staying in the same term
    const preservedNonBase =
      selectedTerm === schedule.semester
        ? schedule.classes.filter((c) => !baseIdSet.has(c.courseId))
        : [];

    const configuredBase: ScheduledClassEntry[] = baseEntries
      .filter((b) => selection.included.has(b.courseId))
      .map((b) => {
        const existing = schedule.classes.find((c) => c.courseId === b.courseId);
        return {
          ...(existing ?? b),
          locked: selection.locked.has(b.courseId),
        };
      });

    onApply(selectedTerm, [...configuredBase, ...preservedNonBase]);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pp-setup-title"
      className="bt-anim-fade fixed inset-0 z-[1250] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-jump-in flex max-h-[88vh] w-full max-w-[560px] flex-col overflow-hidden rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] outline-none"
        style={{ boxShadow: "var(--tooltip-shadow)" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
          <div>
            <h2
              id="pp-setup-title"
              className="m-0 text-[16px] font-semibold leading-5 text-[var(--heading-color)]"
            >
              Term &amp; Current Classes Setup
            </h2>
            <p className="mt-1 mb-0 text-[13px] text-[var(--paragraph-color)]">
              Simulated SIS import · Choose your term, load current classes, and lock compulsory slots
            </p>
          </div>
          <button
            type="button"
            aria-label="Close setup"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="bt-thin-scrollbar flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          {/* Term Selector */}
          <div>
            <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
              Academic Term
            </div>
            <div className="grid grid-cols-2 gap-2">
              {AVAILABLE_TERMS.map((term) => {
                const active = selectedTerm === term;
                return (
                  <button
                    key={term}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleTermChange(term)}
                    className={`flex items-center justify-between rounded-[6px] border px-3 py-2 text-[13px] font-medium cursor-pointer ${
                      active
                        ? "border-[var(--blue-500)] bg-[var(--blue-500-20)]/40 text-[var(--blue-500)]"
                        : "border-[var(--border-color)] bg-[var(--background-color)] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                    }`}
                  >
                    <span>{term}</span>
                    {active && <CheckIcon size={13} />}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[12px] text-[var(--paragraph-color)]">
              <InfoCircleIcon size={13} className="shrink-0 text-[var(--blue-500)]" />
              <span>
                Simulated SIS registration window: <strong>{sisWindow.window}</strong>
              </span>
            </div>
          </div>

          {/* Base Classes Checklist */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
                Your current classes ({selection.included.size}/{baseRows.length} loaded)
              </span>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="text-[12px] font-medium text-[var(--blue-500)] hover:underline cursor-pointer"
              >
                Reset defaults
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {baseRows.map(({ course, detail }) => {
                const isIncluded = selection.included.has(course.id);
                const isLocked = selection.locked.has(course.id);
                return (
                  <div
                    key={course.id}
                    className={`flex items-center justify-between gap-3 rounded-[6px] border px-3.5 py-2.5 ${
                      isIncluded
                        ? "border-[var(--border-color)] bg-[var(--background-color)]"
                        : "border-[var(--border-color)]/60 bg-[var(--backdrop-color)] opacity-70"
                    }`}
                  >
                    <label className="flex min-w-0 flex-1 items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isIncluded}
                        onChange={() => handleToggleInclude(course.id)}
                        className="mt-1 h-4 w-4 accent-[var(--blue-500)] cursor-pointer"
                      />
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[var(--heading-color)]">
                          {course.subject} {course.courseNumber}{" "}
                          <span className="font-medium text-[var(--paragraph-color)]">
                            {formatSectionBadge(course.number)}
                          </span>
                        </div>
                        <div className="truncate text-[12px] text-[var(--description-color)]">
                          {course.title}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--paragraph-color)]">
                          {formatMeetingTime(detail.primaryMeetings[0])} · {course.unitsMax} units
                        </div>
                      </div>
                    </label>

                    <button
                      type="button"
                      disabled={!isIncluded}
                      aria-pressed={isLocked}
                      onClick={() => handleToggleLock(course.id)}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border px-2.5 text-[12px] font-medium disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                        isLocked
                          ? "border-[var(--heading-color)]/40 bg-[var(--button-hover-color)] text-[var(--heading-color)]"
                          : "border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                      }`}
                    >
                      <LockIcon size={12} />
                      <span>{isLocked ? "Locked" : "Lock"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            Cancel (Esc)
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
          >
            <CheckIcon size={14} />
            <span>Apply setup</span>
          </button>
        </div>
      </div>
    </div>
  );
}
