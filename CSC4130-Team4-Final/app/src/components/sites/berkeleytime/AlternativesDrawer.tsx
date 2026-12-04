"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogCourse } from "@/lib/berkeleytime/types";
import type { UserSchedule } from "@/lib/berkeleytime/scheduler-store";
import {
  computeAlternativeSections,
  getSisWindow,
  type AlternativeSectionItem,
} from "@/lib/berkeleytime/plan-logic";
import {
  formatLocationName,
  formatMeetingTime,
  formatSectionBadge,
} from "@/lib/berkeleytime/format-utils";
import {
  ArrowLeftIcon,
  CheckIcon,
  CloseIcon,
  InfoCircleIcon,
  LockIcon,
} from "./icons";
import { useDialogFocus } from "./useDialogFocus";

interface AlternativesDrawerProps {
  schedule: UserSchedule;
  targetCourse: CatalogCourse;
  releasedSeats: Record<string, number>;
  onHoverCourse: (course: CatalogCourse | null) => void;
  onAcceptSection: (course: CatalogCourse) => void;
  onSaveAsOption: (course: CatalogCourse) => void;
  onSimulateSeatRelease: (courseId: string) => void;
  onClose: () => void;
}

export function AlternativesDrawer({
  schedule,
  targetCourse,
  releasedSeats,
  onHoverCourse,
  onAcceptSection,
  onSaveAsOption,
  onSimulateSeatRelease,
  onClose,
}: AlternativesDrawerProps) {
  const [reviewItem, setReviewItem] = useState<AlternativeSectionItem | null>(null);
  const drawerRef = useRef<HTMLElement>(null);
  useDialogFocus(drawerRef, { trapFocus: false });

  const { eligible, excluded } = useMemo(
    () => computeAlternativeSections(schedule, targetCourse, releasedSeats),
    [schedule, targetCourse, releasedSeats]
  );

  const sisWindow = getSisWindow(`${targetCourse.semester} ${targetCourse.year}`);

  // Esc behavior: in Review step -> Back to alternatives; in Drawer -> Close (C09 / C22)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (reviewItem) {
        setReviewItem(null);
      } else {
        onHoverCourse(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [reviewItem, onClose, onHoverCourse]);

  useEffect(() => {
    return () => {
      onHoverCourse(null);
    };
  }, [onHoverCourse]);

  return (
    <aside
      ref={drawerRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="false"
      aria-labelledby="pp-alt-title"
      className="bt-anim-drawer-right absolute top-0 right-0 bottom-0 z-[30] flex w-full max-w-[420px] flex-col border-l border-[var(--border-color)] bg-[var(--foreground-color)] shadow-2xl outline-none"
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--border-color)] px-4 py-3.5">
        <div className="min-w-0">
          {reviewItem ? (
            <button
              type="button"
              onClick={() => setReviewItem(null)}
              className="mb-1 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--blue-500)] hover:underline cursor-pointer"
            >
              <ArrowLeftIcon size={12} />
              <span>Back to alternatives</span>
            </button>
          ) : null}
          <h2
            id="pp-alt-title"
            className="m-0 text-[15px] font-semibold text-[var(--heading-color)]"
          >
            {reviewItem
              ? `Review ${reviewItem.course.subject} ${reviewItem.course.courseNumber} ${formatSectionBadge(reviewItem.course.number)}`
              : `${eligible.length} ${eligible.length === 1 ? "section fits" : "sections fit"} your week`}
          </h2>
          <p className="mt-0.5 mb-0 text-[12px] text-[var(--paragraph-color)]">
            {targetCourse.subject} {targetCourse.courseNumber} · {targetCourse.title}
          </p>
        </div>

        <button
          type="button"
          aria-label="Close alternatives drawer"
          onClick={() => {
            onHoverCourse(null);
            onClose();
          }}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
        >
          <CloseIcon size={14} />
        </button>
      </div>

      {/* Body */}
      <div className="bt-thin-scrollbar flex-1 min-h-0 overflow-y-auto px-4 py-4">
        {reviewItem ? (
          /* Inline Swap / Accept Review Panel (S5 + S8) */
          <div className="flex flex-col gap-4">
            <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] p-3.5 text-[13px]">
              <div className="font-semibold text-[var(--heading-color)]">
                Update {schedule.name} with {reviewItem.course.subject}{" "}
                {reviewItem.course.courseNumber} {formatSectionBadge(reviewItem.course.number)}?
              </div>
              <div className="mt-2 flex flex-col gap-1.5 text-[12px] text-[var(--secondary-color)]">
                <div>
                  <strong className="text-[var(--heading-color)]">Meeting:</strong>{" "}
                  {formatMeetingTime(reviewItem.detail.primaryMeetings[0])} ·{" "}
                  {formatLocationName(reviewItem.detail.primaryMeetings[0]?.location)}
                </div>
                <div>
                  <strong className="text-[var(--heading-color)]">Time trade-off:</strong>{" "}
                  {reviewItem.costLine}
                </div>
                <div>
                  <strong className="text-[var(--heading-color)]">Eligibility:</strong>{" "}
                  No overlap with locked or planned classes · {reviewItem.seats.label}
                </div>
              </div>
            </div>

            {reviewItem.seats.isLowSeats && (
              <div className="rounded-[6px] border border-[var(--amber-500)]/40 bg-[var(--amber-500)]/10 px-3 py-2.5 text-[12px] font-medium text-[var(--amber-500)]">
                Only {reviewItem.seats.openSeats} seat
                {reviewItem.seats.openSeats === 1 ? "" : "s"} left — register in SIS promptly when
                your window opens ({sisWindow.opens}).
              </div>
            )}

            <div className="flex items-start gap-2 rounded-[6px] border border-[var(--blue-500)]/30 bg-[var(--blue-500-20)]/35 px-3 py-2.5 text-[12px] text-[var(--secondary-color)]">
              <InfoCircleIcon size={15} className="mt-0.5 shrink-0 text-[var(--blue-500)]" />
              <span>
                This updates your planning timetable only (with Undo). You still need to register in
                CUHK-SZ SIS.
              </span>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onAcceptSection(reviewItem.course);
                  onClose();
                }}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
              >
                <CheckIcon size={14} />
                <span>Accept and update plan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveAsOption(reviewItem.course);
                }}
                className="inline-flex h-9 w-full items-center justify-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[13px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                Save as new option
              </button>
              <button
                type="button"
                onClick={() => setReviewItem(null)}
                className="inline-flex h-8 w-full items-center justify-center rounded-[4px] text-[12px] font-medium text-[var(--paragraph-color)] hover:text-[var(--heading-color)] cursor-pointer"
              >
                Back to alternatives (Esc)
              </button>
            </div>
          </div>
        ) : (
          /* Alternatives List */
          <div className="flex flex-col gap-4">
            <p className="m-0 text-[12px] text-[var(--paragraph-color)]">
              Hover or focus a section to preview it live on your weekly timetable on the left.
            </p>

            {/* Eligible Sections */}
            <div className="flex flex-col gap-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
                Eligible sections ({eligible.length})
              </div>
              {eligible.length === 0 ? (
                <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] p-3 text-[12px] text-[var(--paragraph-color)]">
                  No open sections fit without overlapping your current classes.
                </div>
              ) : (
                eligible.map((item) => (
                  <div
                    key={item.course.id}
                    onMouseEnter={() => onHoverCourse(item.course)}
                    onMouseLeave={() => onHoverCourse(null)}
                    onFocus={() => onHoverCourse(item.course)}
                    className={`rounded-[8px] border p-3.5 transition-colors ${
                      item.isCurrentInSchedule
                        ? "border-[var(--blue-500)] bg-[var(--blue-500-20)]/20"
                        : "border-[var(--border-color)] bg-[var(--background-color)] hover:border-[var(--blue-500)]/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--heading-color)]">
                          <span>
                            Section {item.course.number}
                          </span>
                          {item.isCurrentInSchedule && (
                            <span className="rounded bg-[var(--blue-500-20)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--blue-500)]">
                              In my plan
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--secondary-color)]">
                          {formatMeetingTime(item.detail.primaryMeetings[0])} ·{" "}
                          {formatLocationName(item.detail.primaryMeetings[0]?.location)}
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                          item.seats.isLowSeats
                            ? "bg-[var(--amber-500)]/15 text-[var(--amber-500)]"
                            : "bg-[var(--emerald-500)]/15 text-[var(--emerald-600)]"
                        }`}
                      >
                        {item.seats.label}
                      </span>
                    </div>

                    {/* Trade-off Cost Line (C19) */}
                    <p className="mt-2 mb-0 text-[12px] text-[var(--paragraph-color)]">
                      {item.costLine}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onHoverCourse(item.course);
                          setReviewItem(item);
                        }}
                        className="inline-flex h-7 items-center rounded-[4px] bg-[var(--blue-500)] px-2.5 text-[12px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
                      >
                        Use this section
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveAsOption(item.course)}
                        className="inline-flex h-7 items-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[12px] font-medium text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                      >
                        Save as option
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Excluded Sections (Conflicts & Full/Waitlist — C25 / C31) */}
            {excluded.length > 0 && (
              <div className="flex flex-col gap-2.5 pt-2 border-t border-[var(--border-color)]">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
                  Excluded sections ({excluded.length})
                </div>
                {excluded.map((item) => (
                  <div
                    key={item.course.id}
                    onMouseEnter={() => onHoverCourse(item.course)}
                    onMouseLeave={() => onHoverCourse(null)}
                    className="rounded-[8px] border border-[var(--border-color)] bg-[var(--backdrop-color)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--heading-color)]">
                          <span>Section {item.course.number}</span>
                          {item.hasLockedConflict && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[var(--red-500)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--red-500)]">
                              <LockIcon size={9} /> Overlaps locked
                            </span>
                          )}
                          {item.seats.isFull && !item.hasLockedConflict && (
                            <span className="rounded bg-[var(--button-hover-color)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--paragraph-color)]">
                              Full
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--paragraph-color)]">
                          {formatMeetingTime(item.detail.primaryMeetings[0])}
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-[var(--paragraph-color)] tabular-nums">
                        {item.seats.label}
                      </span>
                    </div>

                    {item.excludeReason && (
                      <p className="mt-2 mb-0 text-[12px] leading-snug text-[var(--secondary-color)]">
                        {item.excludeReason}
                      </p>
                    )}

                    {/* Simulated Seat Release for full waitlisted sections (C25 / C31) */}
                    {item.seats.isFull && item.conflicts.length === 0 && (
                      <button
                        type="button"
                        onClick={() => onSimulateSeatRelease(item.course.id)}
                        className="mt-2.5 inline-flex h-7 items-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-2.5 text-[11px] font-medium text-[var(--blue-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                      >
                        Simulate 1 dropped seat (SIS waitlist demo)
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
