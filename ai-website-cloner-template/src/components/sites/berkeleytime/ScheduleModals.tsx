"use client";

import { useState } from "react";
import {
  SCHEDULE_COLORS,
  type CustomScheduleEvent,
  type ScheduleColor,
} from "@/lib/berkeleytime/scheduler-store";
import { TIME_OPTIONS } from "@/lib/berkeleytime/format-utils";
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
} from "./icons";

const DAY_PILLS = ["M", "Tu", "W", "Th", "F", "Sa", "Su"] as const;

interface AddEventModalProps {
  onClose: () => void;
  onAdd: (evt: CustomScheduleEvent) => void;
}

export function AddCustomEventModal({ onClose, onAdd }: AddEventModalProps) {
  const [name, setName] = useState("");
  const [start, setStart] = useState("11:30");
  const [end, setEnd] = useState("15:50");
  const [days, setDays] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<ScheduleColor>("gray");
  const [colorOpen, setColorOpen] = useState(false);

  const selectedColor =
    SCHEDULE_COLORS.find((c) => c.id === color) ?? SCHEDULE_COLORS[0];

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const activeDays = days.some(Boolean)
      ? days
      : [true, false, true, false, false, false, false];
    onAdd({
      id: `evt-${Date.now()}`,
      title: trimmed,
      description: description.trim() || undefined,
      location: description.trim() || undefined,
      days: activeDays,
      startTime: `${start}:00`,
      endTime: `${end}:00`,
      color,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-add-event-title"
      className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-jump-in w-full max-w-[512px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
        style={{ boxShadow: "var(--tooltip-shadow)" }}
      >
        <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
          <div>
            <h2
              id="bt-add-event-title"
              className="m-0 text-[16px] font-semibold text-[var(--heading-color)]"
            >
              Add a custom event
            </h2>
            <p className="mt-1 mb-0 text-[14px] text-[var(--paragraph-color)]">
              Insert a custom event in your schedule
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-4 px-5 py-5">
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--label-color)]">
              Name
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter a name"
              className="h-9 w-[210px] max-w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none placeholder:text-[var(--label-color)] focus:border-[var(--blue-500)]"
            />
          </div>

          {/* Time */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--label-color)]">
              Time
            </label>
            <div className="flex items-center gap-3">
              <input
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="h-9 rounded-[4px] border border-transparent bg-transparent px-1 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
              />
              <ArrowRightIcon size={14} className="text-[var(--paragraph-color)]" />
              <input
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="h-9 rounded-[4px] border border-transparent bg-transparent px-1 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
              />
            </div>
          </div>

          {/* Repeat days */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--label-color)]">
              Repeat
            </label>
            <div className="flex w-fit gap-1.5">
              {DAY_PILLS.map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  aria-pressed={days[idx]}
                  onClick={() =>
                    setDays((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                  }
                  className={`flex h-9 w-9 items-center justify-center rounded-[8px] border text-[13px] font-medium cursor-pointer ${
                    days[idx]
                      ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                      : "border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--label-color)]">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter a description"
              className="h-9 w-[210px] max-w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none placeholder:text-[var(--label-color)] focus:border-[var(--blue-500)]"
            />
          </div>

          {/* Color Dropdown */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--label-color)]">
              Color
            </label>
            <div className="relative w-fit">
              <button
                type="button"
                onClick={() => setColorOpen((v) => !v)}
                className="flex h-9 min-w-[120px] items-center justify-between gap-2 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: selectedColor.dot }}
                  />
                  <span>{selectedColor.label}</span>
                </span>
                <ChevronDownIcon size={13} className="text-[var(--label-color)]" />
              </button>
              {colorOpen && (
                <div
                  className="bt-anim-dropdown-up absolute left-0 bottom-[calc(100%+4px)] z-[30] w-[148px] rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                  style={{ boxShadow: "var(--menu-shadow)" }}
                >
                  {SCHEDULE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setColor(c.id);
                        setColorOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-[4px] px-2.5 py-1.5 text-left text-[13px] cursor-pointer ${
                        color === c.id
                          ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                          : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: c.dot }}
                      />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--border-color)] px-5 py-4">
          <button
            type="button"
            disabled={!name.trim()}
            onClick={handleSubmit}
            className="inline-flex h-8 items-center gap-2 rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] disabled:opacity-50 cursor-pointer"
          >
            <span>Add</span>
            <ArrowRightIcon size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

interface GenerateModalProps {
  onClose: () => void;
  onGenerate: (summary: string) => void;
}

export function GenerateModal({ onClose, onGenerate }: GenerateModalProps) {
  const [noBefore, setNoBefore] = useState("Any time");
  const [noAfter, setNoAfter] = useState("Any time");
  const [freeDays, setFreeDays] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [openOnly, setOpenOnly] = useState(false);
  const [sortBy, setSortBy] = useState("Fewest gaps between classes");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-gen-title"
      className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-jump-in w-full max-w-[1100px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
        style={{ boxShadow: "var(--tooltip-shadow)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
          <h2
            id="bt-gen-title"
            className="m-0 text-[20px] font-semibold text-[var(--heading-color)]"
          >
            Schedule preferences
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-5 px-6 py-6">
          <div className="flex flex-col gap-2">
            <label className="text-[14px] font-medium text-[var(--heading-color)]">
              No classes before
            </label>
            <select
              value={noBefore}
              onChange={(e) => setNoBefore(e.target.value)}
              className="h-11 w-[290px] max-w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
            >
              <option value="Any time">Any time</option>
              {TIME_OPTIONS.slice(0, 14).map((t) => (
                <option key={t.value} value={t.label}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[14px] font-medium text-[var(--heading-color)]">
              No classes after
            </label>
            <select
              value={noAfter}
              onChange={(e) => setNoAfter(e.target.value)}
              className="h-11 w-[290px] max-w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
            >
              <option value="Any time">Any time</option>
              {TIME_OPTIONS.slice(8).map((t) => (
                <option key={t.value} value={t.label}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[14px] font-medium text-[var(--heading-color)]">
              Keep these days free
            </label>
            <div className="flex w-fit gap-1.5">
              {DAY_PILLS.map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  aria-pressed={freeDays[idx]}
                  onClick={() =>
                    setFreeDays((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                  }
                  className={`flex h-9 w-9 items-center justify-center rounded-[8px] border text-[13px] font-medium cursor-pointer ${
                    freeDays[idx]
                      ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                      : "border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setOpenOnly((v) => !v)}
              className="inline-flex w-fit items-center gap-2.5 text-[14px] text-[var(--paragraph-color)] cursor-pointer"
            >
              <span
                className={`grid h-4 w-4 place-items-center rounded-[4px] ${
                  openOnly
                    ? "bg-[var(--blue-500)] text-white"
                    : "border-2 border-[var(--paragraph-color)]"
                }`}
              >
                {openOnly && <CheckIcon size={11} />}
              </span>
              <span>Only use open sections</span>
            </button>
            <p className="m-0 max-w-[320px] text-[12px] leading-relaxed text-[var(--label-color)]">
              These are rules: schedules that break them are left out, even ones
              that use your locked sections.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[14px] font-medium text-[var(--heading-color)]">
              Sort by
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-11 w-[290px] max-w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
            >
              <option value="Fewest gaps between classes">
                Fewest gaps between classes
              </option>
              <option value="Earliest end time">Earliest end time</option>
              <option value="Latest start time">Latest start time</option>
              <option value="Most compact days">Most compact days</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-color)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-[4px] border border-[var(--border-color)] px-3.5 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onGenerate(`Optimized sections (${sortBy})`);
              onClose();
            }}
            className="inline-flex h-9 items-center rounded-[4px] bg-[var(--blue-500)] px-4 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
          >
            Show schedules
          </button>
        </div>
      </div>
    </div>
  );
}

interface CloneModalProps {
  sourceName: string;
  onClose: () => void;
  onConfirm: (newName: string, includeEvents: boolean) => void;
}

export function CloneScheduleModal({
  sourceName,
  onClose,
  onConfirm,
}: CloneModalProps) {
  const [name, setName] = useState(`${sourceName} (Copy)`);
  const [includeEvents, setIncludeEvents] = useState(true);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-jump-in w-full max-w-[460px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
        style={{ boxShadow: "var(--tooltip-shadow)" }}
      >
        <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
          <div>
            <h2 className="m-0 text-[16px] font-semibold text-[var(--heading-color)]">
              Clone schedule
            </h2>
            <p className="mt-1 mb-0 text-[14px] text-[var(--paragraph-color)]">
              Create a copy of this schedule
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-4 px-5 py-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--label-color)]">
              Name
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
            />
          </div>

          <button
            type="button"
            onClick={() => setIncludeEvents((v) => !v)}
            className="inline-flex w-fit items-center gap-2.5 text-[14px] text-[var(--paragraph-color)] cursor-pointer"
          >
            <span
              className={`grid h-4 w-4 place-items-center rounded-[4px] ${
                includeEvents
                  ? "bg-[var(--blue-500)] text-white"
                  : "border-2 border-[var(--paragraph-color)]"
              }`}
            >
              {includeEvents && <CheckIcon size={11} />}
            </span>
            <span>Include custom events</span>
          </button>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => {
              onConfirm(name.trim(), includeEvents);
              onClose();
            }}
            className="inline-flex h-8 items-center rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] disabled:opacity-50 cursor-pointer"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

interface ShareModalProps {
  scheduleId: string;
  onClose: () => void;
  onCopied: () => void;
}

export function ShareScheduleModal({
  scheduleId,
  onClose,
  onCopied,
}: ShareModalProps) {
  const [publicLink, setPublicLink] = useState(false);
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/schedules/${scheduleId}`
      : `http://localhost:3000/schedules/${scheduleId}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-share-title"
      className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bt-anim-jump-in w-full max-w-[512px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
        style={{ boxShadow: "var(--tooltip-shadow)" }}
      >
        <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
          <div>
            <h2
              id="bt-share-title"
              className="m-0 text-[16px] font-semibold text-[var(--heading-color)]"
            >
              Share schedule
            </h2>
            <p className="mt-1 mb-0 text-[14px] text-[var(--paragraph-color)]">
              Manage who can view your schedule
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-3.5 px-5 py-5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="h-9 flex-1 min-w-0 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[13px] text-[var(--heading-color)] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl).catch(() => {});
                onCopied();
              }}
              className="inline-flex h-9 shrink-0 items-center rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
            >
              Copy link
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPublicLink((v) => !v)}
            className="inline-flex w-fit items-center gap-2.5 text-[14px] text-[var(--paragraph-color)] cursor-pointer"
          >
            <span
              className={`grid h-4 w-4 place-items-center rounded-[4px] ${
                publicLink
                  ? "bg-[var(--blue-500)] text-white"
                  : "border-2 border-[var(--paragraph-color)]"
              }`}
            >
              {publicLink && <CheckIcon size={11} />}
            </span>
            <span>Anyone with the link can view</span>
          </button>
        </div>
      </div>
    </div>
  );
}
