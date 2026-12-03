"use client";

import { useEffect, useRef } from "react";
import { CloseIcon, InfoCircleIcon, LockIcon } from "./icons";
import { useDialogFocus } from "./useDialogFocus";

interface HelpModalProps {
  onClose: () => void;
  onResetDemo: () => void;
}

export function HelpModal({ onClose, onResetDemo }: HelpModalProps) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pp-help-title"
      className="bt-anim-fade fixed inset-0 z-[1300] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-jump-in flex max-h-[88vh] w-full max-w-[580px] flex-col overflow-hidden rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] outline-none"
        style={{ boxShadow: "var(--tooltip-shadow)" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
          <div>
            <h2
              id="pp-help-title"
              className="m-0 text-[16px] font-semibold leading-5 text-[var(--heading-color)]"
            >
              How PlanPlayground works
            </h2>
            <p className="mt-1 mb-0 text-[13px] text-[var(--paragraph-color)]">
              Planning tool for CUHK-SZ students · does not register classes in SIS
            </p>
          </div>
          <button
            type="button"
            aria-label="Close help"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="bt-thin-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 text-[13px] leading-relaxed text-[var(--secondary-color)]">
          {/* 3-Step Workflow */}
          <section>
            <h3 className="m-0 mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
              Three-step planning flow
            </h3>
            <ol className="m-0 flex flex-col gap-2 pl-5">
              <li>
                <strong className="text-[var(--heading-color)]">Preview on your real week:</strong>{" "}
                Open <strong>Scheduler</strong>, click <strong>Add class</strong>, and hover or
                select a section (e.g. <code>CSC 3150 #A</code>) to see dashed{" "}
                <strong>Preview</strong> blocks on your timetable before changing anything.
              </li>
              <li>
                <strong className="text-[var(--heading-color)]">Resolve conflicts &amp; compare options:</strong>{" "}
                Compulsory classes like <code>CSC 3170</code> are <strong>Locked</strong>. If a
                section overlaps (e.g. <code>CSC 3150 #C</code>), choose{" "}
                <strong>Find alternatives</strong> to inspect non-overlapping sections and free-time
                trade-offs, or use <strong>Compare</strong> to view two schedules side by side.
              </li>
              <li>
                <strong className="text-[var(--heading-color)]">Hand off to CUHK-SZ SIS:</strong>{" "}
                Click <strong>Use this section</strong> to review before updating your plan (with
                10 s <strong>Undo</strong> and <strong>Restore</strong>). Use <strong>Setup</strong>{" "}
                in Scheduler to adjust term &amp; locked classes, or <strong>Ready for SIS</strong>{" "}
                to check remaining seats, print, export <code>.ics</code>, or open the simulated SIS
                checklist.
              </li>
            </ol>
          </section>

          {/* Glossary of States */}
          <section>
            <h3 className="m-0 mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
              Glossary of timetable states
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] p-3">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--heading-color)]">
                  <span className="inline-block h-3 w-3 rounded-[2px] border-2 border-dashed border-[var(--blue-500)]" />
                  <span>Preview</span>
                </div>
                <p className="mt-1 mb-0 text-[12px] text-[var(--paragraph-color)]">
                  Temporary dashed blocks on your week. Nothing in your plan has changed yet.
                </p>
              </div>
              <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] p-3">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--heading-color)]">
                  <span className="inline-block h-3 w-3 rounded-[2px] bg-[var(--emerald-500)]" />
                  <span>In my plan</span>
                </div>
                <p className="mt-1 mb-0 text-[12px] text-[var(--paragraph-color)]">
                  Accepted into your planning timetable. Registration in SIS is still required.
                </p>
              </div>
              <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] p-3">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--heading-color)]">
                  <LockIcon size={12} className="text-[var(--heading-color)]" />
                  <span>Locked</span>
                </div>
                <p className="mt-1 mb-0 text-[12px] text-[var(--paragraph-color)]">
                  Compulsory class in your week. Conflicting sections cannot overwrite it.
                </p>
              </div>
              <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] p-3">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--heading-color)]">
                  <span className="inline-block h-3 w-3 rounded-[2px] border border-[var(--blue-500)] bg-[var(--blue-500-20)]" />
                  <span>Saved in Options</span>
                </div>
                <p className="mt-1 mb-0 text-[12px] text-[var(--paragraph-color)]">
                  Alternative schedules saved in Scheduler so you can compare weeks side by side.
                </p>
              </div>
            </div>
          </section>

          {/* Keyboard Shortcuts */}
          <section>
            <h3 className="m-0 mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
              Keyboard shortcuts
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-[6px] border border-[var(--border-color)] bg-[var(--background-color)] px-3.5 py-2.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--paragraph-color)]">Open help</span>
                <kbd className="rounded border border-[var(--border-color)] bg-[var(--foreground-color)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--heading-color)]">
                  ?
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--paragraph-color)]">Focus search</span>
                <kbd className="rounded border border-[var(--border-color)] bg-[var(--foreground-color)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--heading-color)]">
                  /
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--paragraph-color)]">Close panel / preview</span>
                <kbd className="rounded border border-[var(--border-color)] bg-[var(--foreground-color)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--heading-color)]">
                  Esc
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--paragraph-color)]">Navigate controls</span>
                <kbd className="rounded border border-[var(--border-color)] bg-[var(--foreground-color)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--heading-color)]">
                  Tab
                </kbd>
              </div>
            </div>
          </section>

          {/* Simulated data note */}
          <div className="flex items-start gap-2 rounded-[6px] border border-[var(--border-color)] bg-[var(--backdrop-color)] px-3 py-2.5 text-[12px] text-[var(--paragraph-color)]">
            <InfoCircleIcon size={15} className="mt-0.5 shrink-0" />
            <span>
              Course seat counts, waitlist queues, historical GPAs, and the SIS registration page
              use synthetic CUHK-SZ sample data stored locally in this browser.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-color)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--red-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            Reset sample data
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
