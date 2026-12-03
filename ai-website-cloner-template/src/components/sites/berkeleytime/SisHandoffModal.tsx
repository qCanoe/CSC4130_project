"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  generateScheduleIcs,
  getScheduleUnits,
  loadReleasedSeats,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import {
  getScheduleConflictPairs,
  getSeatSummary,
  getSisWindow,
} from "@/lib/berkeleytime/plan-logic";
import {
  formatMeetingTime,
  formatSectionBadge,
} from "@/lib/berkeleytime/format-utils";
import {
  getCatalogCourseById,
  getCourseDetail,
} from "@/lib/berkeleytime/catalog-store";
import {
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  InfoCircleIcon,
  LockIcon,
  UploadIcon,
} from "./icons";
import { useDialogFocus } from "./useDialogFocus";

interface SisHandoffModalProps {
  schedule: UserSchedule;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function SisHandoffModal({ schedule, onClose, onNotify }: SisHandoffModalProps) {
  const [copied, setCopied] = useState(false);
  const [releasedSeats] = useState<Record<string, number>>(() => loadReleasedSeats());
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, { trapFocus: true });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sisWindow = getSisWindow(schedule.semester);
  const totalUnits = getScheduleUnits(schedule);
  const conflicts = getScheduleConflictPairs(schedule);

  const items = schedule.classes
    .filter((entry) => !entry.hidden)
    .map((entry) => {
      const course = getCatalogCourseById(entry.courseId);
      if (!course) return null;
      const detail = getCourseDetail(course);
      const seats = getSeatSummary(course, detail, releasedSeats);
      return { entry, course, detail, seats };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const handleCopyChecklist = async () => {
    const lines = [
      `PlanPlayground — Ready for CUHK-SZ SIS (${schedule.name}, ${schedule.semester})`,
      `SIS Registration Window: ${sisWindow.window} (sample)`,
      `Total: ${items.length} classes, ${totalUnits} units`,
      "",
      ...items.map(
        ({ course, detail, entry, seats }) =>
          `- ${course.subject} ${course.courseNumber} ${formatSectionBadge(course.number)} — ${course.title} (${formatMeetingTime(detail.primaryMeetings[0])}) [${seats.label}]${entry.locked ? " [Locked]" : ""}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    onNotify?.("Copied SIS registration checklist");
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleExportIcs = () => {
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
    onNotify?.(`Exported ${schedule.name.replace(/\s+/g, "_")}.ics`);
  };

  const handlePrintChecklist = () => {
    const win = window.open("", "_blank", "noopener,noreferrer");
    if (!win) {
      window.print();
      return;
    }
    const rows = items
      .map(
        ({ entry, course, detail, seats }) => `
        <tr>
          <td><strong>${escapeHtml(`${course.subject} ${course.courseNumber} ${formatSectionBadge(course.number)}`)}</strong>${entry.locked ? " (Locked)" : ""}</td>
          <td>${escapeHtml(course.title)}</td>
          <td>${escapeHtml(detail.ccn ? `#${detail.ccn}` : "—")}</td>
          <td>${escapeHtml(formatMeetingTime(detail.primaryMeetings[0]))}</td>
          <td>${escapeHtml(seats.label)}</td>
        </tr>`
      )
      .join("");

    win.document.open();
    win.document.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(schedule.name)} — Ready for CUHK-SZ SIS</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; padding: 24px; line-height: 1.5; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .meta { color: #4b5563; font-size: 13px; margin: 0 0 16px; }
    .notice { border: 1px solid #bfdbfe; background: #eff6ff; padding: 10px 12px; border-radius: 6px; font-size: 13px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; }
    th { background: #f3f4f6; font-weight: 600; }
  </style>
</head>
<body>
  <h1>PlanPlayground — Ready for CUHK-SZ SIS</h1>
  <p class="meta">${escapeHtml(schedule.name)} · ${escapeHtml(schedule.semester)} · ${items.length} classes, ${totalUnits} units</p>
  <div class="notice"><strong>Planning timetable only — not registered yet.</strong> SIS Registration Window: ${escapeHtml(sisWindow.window)} (sample).</div>
  <table>
    <thead>
      <tr>
        <th>Section</th>
        <th>Course Title</th>
        <th>Class #</th>
        <th>Meeting Time</th>
        <th>Seats (Sample)</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`);
    win.document.close();
    win.focus();
    win.print();
    onNotify?.("Opened printable SIS checklist");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pp-sis-title"
      className="bt-anim-fade fixed inset-0 z-[1250] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-jump-in flex max-h-[88vh] w-full max-w-[600px] flex-col overflow-hidden rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] outline-none"
        style={{ boxShadow: "var(--tooltip-shadow)" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
          <div>
            <h2
              id="pp-sis-title"
              className="m-0 text-[16px] font-semibold leading-5 text-[var(--heading-color)]"
            >
              Ready for CUHK-SZ SIS
            </h2>
            <p className="mt-1 mb-0 text-[13px] text-[var(--paragraph-color)]">
              {schedule.name} · {schedule.semester} · {items.length} classes, {totalUnits} units
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Ready for SIS summary"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="bt-thin-scrollbar flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          {/* Planning-only boundary notice (C07 / C27) */}
          <div className="flex items-start gap-2.5 rounded-[6px] border border-[var(--blue-500)]/30 bg-[var(--blue-500-20)]/40 px-3.5 py-2.5 text-[13px] text-[var(--heading-color)]">
            <InfoCircleIcon size={16} className="mt-0.5 shrink-0 text-[var(--blue-500)]" />
            <div>
              <strong>Planning timetable only — not registered yet.</strong>{" "}
              <span className="text-[var(--secondary-color)]">
                Your SIS registration window for {schedule.semester} is{" "}
                <strong>{sisWindow.window}</strong> (sample). Complete enrollment inside CUHK-SZ
                SIS once the window opens.
              </span>
            </div>
          </div>

          {conflicts.length > 0 && (
            <div className="rounded-[6px] border border-[var(--red-500)]/40 bg-[var(--red-500)]/10 px-3.5 py-2.5 text-[13px] text-[var(--red-600)]">
              <strong>Time overlap warning:</strong> This schedule currently has {conflicts.length}{" "}
              overlapping meeting slot{conflicts.length === 1 ? "" : "s"} ({conflicts[0].summary}).
              SIS will reject overlapping registrations.
            </div>
          )}

          {/* Sections Checklist */}
          <div className="flex flex-col gap-2">
            <div className="text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
              Sections to register in SIS
            </div>
            {items.length === 0 ? (
              <p className="m-0 rounded-[6px] border border-[var(--border-color)] p-4 text-[13px] text-[var(--paragraph-color)]">
                No visible classes in this schedule yet. Add a course in Scheduler first.
              </p>
            ) : (
              items.map(({ entry, course, detail, seats }) => (
                <div
                  key={course.id}
                  className="flex items-start justify-between gap-3 rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] px-3.5 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[14px] font-semibold text-[var(--heading-color)]">
                      <span>
                        {course.subject} {course.courseNumber} {formatSectionBadge(course.number)}
                      </span>
                      {entry.locked && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--button-hover-color)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--secondary-color)]">
                          <LockIcon size={10} /> Locked
                        </span>
                      )}
                      {detail.ccn && (
                        <span className="text-[12px] font-normal text-[var(--label-color)] tabular-nums">
                          Class #{detail.ccn}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[13px] text-[var(--description-color)]">
                      {course.title}
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--paragraph-color)]">
                      {formatMeetingTime(detail.primaryMeetings[0])} · {course.unitsMax} units
                    </div>
                    {seats.isLowSeats && (
                      <div className="mt-1 text-[12px] font-medium text-[var(--amber-500)]">
                        Only {seats.openSeats} seat{seats.openSeats === 1 ? "" : "s"} left —
                        register in SIS as soon as your window opens.
                      </div>
                    )}
                    {seats.isFull && (
                      <div className="mt-1 text-[12px] font-medium text-[var(--red-500)]">
                        Full ({seats.waitlistedCount} ahead on waitlist). Dropped seats release to
                        the SIS waitlist queue first.
                      </div>
                    )}
                  </div>

                  <span
                    className={`shrink-0 rounded-[4px] px-2 py-1 text-[12px] font-medium tabular-nums ${
                      seats.isFull
                        ? "bg-[var(--red-500)]/15 text-[var(--red-500)]"
                        : seats.isLowSeats
                          ? "bg-[var(--amber-500)]/15 text-[var(--amber-500)]"
                          : "bg-[var(--emerald-500)]/15 text-[var(--emerald-600)]"
                    }`}
                  >
                    {seats.label}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyChecklist}
              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
            >
              {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
              <span>{copied ? "Copied" : "Copy list"}</span>
            </button>
            <button
              type="button"
              onClick={handleExportIcs}
              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
            >
              <UploadIcon size={13} />
              <span>Export .ics</span>
            </button>
            <button
              type="button"
              onClick={handlePrintChecklist}
              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
            >
              <span>Print</span>
            </button>
          </div>

          <Link
            href={`/sis?scheduleId=${encodeURIComponent(schedule.id)}`}
            onClick={onClose}
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white no-underline hover:bg-[var(--blue-hover)]"
          >
            <span>Open Simulated SIS</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
