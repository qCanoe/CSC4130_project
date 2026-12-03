"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ThemePreference } from "@/lib/berkeleytime/types";
import {
  createDefaultSchedules,
  formatClassesAndUnits,
  getScheduleUnits,
  loadSchedules,
  pushScheduleHistory,
  saveSchedules,
  subscribeScheduleSync,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import { computeScheduleDiff, getSisWindow } from "@/lib/berkeleytime/plan-logic";
import { WeeklyScheduleGrid } from "./WeeklyScheduleGrid";
import { CheckIcon, ChevronDownIcon, CloseIcon, InfoCircleIcon } from "./icons";
import { useDialogFocus } from "./useDialogFocus";

interface ScheduleCompareClientProps {
  scheduleId: string;
}

export function ScheduleCompareClient({ scheduleId }: ScheduleCompareClientProps) {
  const router = useRouter();
  const [schedules, setSchedules] = useState<UserSchedule[]>(() =>
    createDefaultSchedules()
  );
  const [compareId, setCompareId] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Explicit no-default selection (C16): student must choose before accepting
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const reviewDialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(reviewDialogRef, { trapFocus: true, active: reviewOpen });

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
    const timer = window.setTimeout(sync, 0);
    const unsub = subscribeScheduleSync(sync);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  // Esc closes Review modal -> stays in Compare (C22)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (reviewOpen) {
          e.preventDefault();
          setReviewOpen(false);
        } else if (dropdownOpen) {
          setDropdownOpen(false);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reviewOpen, dropdownOpen]);

  const leftSchedule = useMemo(
    () => schedules.find((s) => s.id === scheduleId) ?? schedules[0] ?? null,
    [schedules, scheduleId]
  );

  const otherSchedules = useMemo(
    () => schedules.filter((s) => s.id !== leftSchedule?.id),
    [schedules, leftSchedule?.id]
  );

  const rightSchedule = useMemo(
    () => (compareId ? schedules.find((s) => s.id === compareId) ?? null : null),
    [schedules, compareId]
  );

  const diff = useMemo(
    () =>
      leftSchedule && rightSchedule
        ? computeScheduleDiff(leftSchedule, rightSchedule)
        : null,
    [leftSchedule, rightSchedule]
  );

  const chosenSchedule = useMemo(
    () => (chosenId ? schedules.find((s) => s.id === chosenId) ?? null : null),
    [schedules, chosenId]
  );

  const handleConfirmAccept = () => {
    if (!chosenSchedule) return;
    pushScheduleHistory(`Accepted "${chosenSchedule.name}" from Compare`, schedules);
    const next = schedules.map((s) => ({
      ...s,
      isActivePlan: s.id === chosenSchedule.id,
      updatedAt: s.id === chosenSchedule.id ? new Date().toISOString() : s.updatedAt,
    }));
    saveSchedules(next);
    setSchedules(next);
    setReviewOpen(false);
    router.push(`/schedules/${chosenSchedule.id}?accepted=1`);
  };

  const sisWindow = getSisWindow(chosenSchedule?.semester ?? leftSchedule?.semester ?? "Fall 2026");

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--background-color)]">
      {/* Preserved 50/50 Split Comparison Panes */}
      <div className="flex flex-1 min-h-0 w-full flex-col md:flex-row overflow-hidden">
        {/* Left 50% Pane */}
        <section className="flex h-1/2 md:h-full w-full md:w-1/2 flex-col border-b md:border-b-0 md:border-r border-[var(--border-color)] overflow-hidden">
          {/* Left 56px Header */}
          <div className="flex h-[56px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-4">
            <span className="truncate text-[15px] font-semibold text-[var(--heading-color)]">
              {leftSchedule?.name ?? "Schedule"}
            </span>
            {leftSchedule && rightSchedule && (
              <button
                type="button"
                aria-pressed={chosenId === leftSchedule.id}
                onClick={() =>
                  setChosenId((prev) =>
                    prev === leftSchedule.id ? null : leftSchedule.id
                  )
                }
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border px-2.5 text-[12px] font-medium cursor-pointer ${
                  chosenId === leftSchedule.id
                    ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                    : "border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                }`}
              >
                {chosenId === leftSchedule.id && <CheckIcon size={12} />}
                <span>Choose this option</span>
              </button>
            )}
          </div>

          {/* Left 32px Context Bar */}
          <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 text-[12px] font-medium text-[var(--paragraph-color)]">
            <span>{leftSchedule?.semester ?? ""}</span>
            <span className="tabular-nums">
              {leftSchedule
                ? formatClassesAndUnits(
                    leftSchedule.classes.length,
                    getScheduleUnits(leftSchedule)
                  )
                : "No classes, 0 unit"}
            </span>
          </div>

          {/* Explicit Diff Summary Strip (C20) when comparing two schedules */}
          {diff && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-1.5 text-[12px] text-[var(--secondary-color)]">
              <span>
                <strong className="text-[var(--heading-color)]">Frees:</strong>{" "}
                {diff.freesInLeft.length > 0 ? diff.freesInLeft.join(", ") : "same half-days"}
              </span>
              {diff.leftOnlyLabels.length > 0 && (
                <span>
                  <strong className="text-[var(--heading-color)]">Unique:</strong>{" "}
                  {diff.leftOnlyLabels.join(", ")}
                </span>
              )}
              {diff.leftConflictCount > 0 && (
                <span className="font-medium text-[var(--red-500)]">
                  {diff.leftConflictCount} overlap{diff.leftConflictCount === 1 ? "" : "s"}
                </span>
              )}
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-hidden">
            <WeeklyScheduleGrid schedule={leftSchedule} />
          </div>
        </section>

        {/* Right 50% Pane */}
        <section className="flex h-1/2 md:h-full w-full md:w-1/2 flex-col overflow-hidden">
          {/* Right 56px Header with Schedule Picker + Choose + Close button */}
          <div className="flex h-[56px] shrink-0 items-center gap-2 border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-3">
            <div className="relative flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className={`flex h-10 w-full items-center justify-between rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] cursor-pointer ${
                  rightSchedule
                    ? "text-[var(--heading-color)]"
                    : "text-[var(--label-color)]"
                }`}
              >
                <span className="truncate">
                  {rightSchedule
                    ? `${rightSchedule.name} (${rightSchedule.semester})`
                    : "Select a schedule to compare"}
                </span>
                <span className="ml-2 flex h-5 items-center border-l border-[var(--border-color)] pl-2.5 text-[var(--label-color)]">
                  <ChevronDownIcon size={14} />
                </span>
              </button>

              {dropdownOpen && (
                <div
                  className="bt-anim-dropdown-down absolute left-0 right-0 top-[calc(100%+4px)] z-[40] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                  style={{ boxShadow: "var(--menu-shadow)" }}
                >
                  {otherSchedules.length === 0 ? (
                    <div className="px-3 py-2 text-[13px] text-[var(--label-color)]">
                      No other schedules available
                    </div>
                  ) : (
                    otherSchedules.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setCompareId(s.id);
                          setChosenId(null);
                          setDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-[4px] px-3 py-2 text-left text-[13px] cursor-pointer ${
                          compareId === s.id
                            ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                            : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                        }`}
                      >
                        <span className="truncate">{s.name}</span>
                        <span className="shrink-0 text-[12px] text-[var(--label-color)]">
                          {s.semester}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {rightSchedule && (
              <button
                type="button"
                aria-pressed={chosenId === rightSchedule.id}
                onClick={() =>
                  setChosenId((prev) =>
                    prev === rightSchedule.id ? null : rightSchedule.id
                  )
                }
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border px-2.5 text-[12px] font-medium cursor-pointer ${
                  chosenId === rightSchedule.id
                    ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                    : "border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                }`}
              >
                {chosenId === rightSchedule.id && <CheckIcon size={12} />}
                <span>Choose this option</span>
              </button>
            )}

            <Link
              href={`/schedules/${leftSchedule?.id ?? scheduleId}`}
              aria-label="Close compare view"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
            >
              <CloseIcon size={14} />
            </Link>
          </div>

          {/* Right 32px Context Bar */}
          <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 text-[12px] font-medium text-[var(--paragraph-color)]">
            <span>{rightSchedule?.semester ?? ""}</span>
            <span className="tabular-nums">
              {rightSchedule
                ? formatClassesAndUnits(
                    rightSchedule.classes.length,
                    getScheduleUnits(rightSchedule)
                  )
                : "No classes, 0 unit"}
            </span>
          </div>

          {/* Explicit Diff Summary Strip (C20) */}
          {diff && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-1.5 text-[12px] text-[var(--secondary-color)]">
              <span>
                <strong className="text-[var(--heading-color)]">Frees:</strong>{" "}
                {diff.freesInRight.length > 0 ? diff.freesInRight.join(", ") : "same half-days"}
              </span>
              {diff.rightOnlyLabels.length > 0 && (
                <span>
                  <strong className="text-[var(--heading-color)]">Unique:</strong>{" "}
                  {diff.rightOnlyLabels.join(", ")}
                </span>
              )}
              {diff.rightConflictCount > 0 && (
                <span className="font-medium text-[var(--red-500)]">
                  {diff.rightConflictCount} overlap{diff.rightConflictCount === 1 ? "" : "s"}
                </span>
              )}
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-hidden">
            <WeeklyScheduleGrid schedule={rightSchedule} />
          </div>
        </section>
      </div>

      {/* Slim Bottom Decision Bar (only shown when a comparison schedule is selected — C16) */}
      {leftSchedule && rightSchedule && (
        <div className="flex h-12 shrink-0 items-center justify-between border-t border-[var(--border-color)] bg-[var(--foreground-color)] px-4 text-[13px]">
          <span id="pp-compare-choice-hint" className="text-[var(--paragraph-color)]">
            {chosenSchedule
              ? `Selected: ${chosenSchedule.name} · Planning tool only (does not register in SIS).`
              : "No option selected yet. Choose either schedule above to review and set it as your active plan."}
          </span>
          <button
            type="button"
            disabled={!chosenSchedule}
            aria-describedby="pp-compare-choice-hint"
            onClick={() => setReviewOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>
              {chosenSchedule ? `Review ${chosenSchedule.name}` : "Choose an option"}
            </span>
          </button>
        </div>
      )}

      {/* Review & Accept Dialog (S8 — Esc means Back) */}
      {reviewOpen && chosenSchedule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pp-cmp-review-title"
          className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
          onClick={() => setReviewOpen(false)}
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
                  id="pp-cmp-review-title"
                  className="m-0 text-[16px] font-semibold text-[var(--heading-color)]"
                >
                  Set &ldquo;{chosenSchedule.name}&rdquo; as your active plan?
                </h2>
                <p className="mt-1 mb-0 text-[13px] text-[var(--paragraph-color)]">
                  {chosenSchedule.semester} ·{" "}
                  {formatClassesAndUnits(
                    chosenSchedule.classes.length,
                    getScheduleUnits(chosenSchedule)
                  )}
                </p>
              </div>
              <button
                type="button"
                aria-label="Back to compare"
                onClick={() => setReviewOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                <CloseIcon size={14} />
              </button>
            </div>

            <div className="flex flex-col gap-3 px-5 py-4 text-[13px] text-[var(--secondary-color)]">
              <div className="flex items-start gap-2 rounded-[6px] border border-[var(--blue-500)]/30 bg-[var(--blue-500-20)]/35 px-3 py-2.5 text-[12px]">
                <InfoCircleIcon size={15} className="mt-0.5 shrink-0 text-[var(--blue-500)]" />
                <span>
                  This updates your planning timetable only (with 10 s Undo &amp; Restore). You
                  still need to register in CUHK-SZ SIS during{" "}
                  <strong>{sisWindow.window}</strong> (sample).
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                Back (Esc)
              </button>
              <button
                type="button"
                onClick={handleConfirmAccept}
                className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
              >
                <CheckIcon size={14} />
                <span>Accept and update plan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
