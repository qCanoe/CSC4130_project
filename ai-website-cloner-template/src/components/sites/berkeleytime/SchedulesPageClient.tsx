"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createDefaultSchedules,
  loadSchedules,
  popScheduleHistory,
  pushScheduleHistory,
  saveSchedules,
  subscribeScheduleSync,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import { CATALOG_DATA } from "@/lib/berkeleytime/utils";
import { useBerkeleytimeShell } from "./BerkeleytimeShell";
import { Footer } from "./Footer";
import { MiniCalendarPreview } from "./MiniCalendarPreview";
import {
  ArrowRightIcon,
  CalendarIcon,
  ChevronDownIcon,
  CloseIcon,
  EditPencilIcon,
  MoreHorizIcon,
  PlusIcon,
  TrashIcon,
} from "./icons";

export function SchedulesPageClient() {
  const router = useRouter();
  const { theme, setTheme, signedIn, signIn } = useBerkeleytimeShell();
  const [schedules, setSchedules] = useState<UserSchedule[]>(() =>
    createDefaultSchedules()
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSemester, setNewSemester] = useState("Fall 2026");
  const [semDropdownOpen, setSemDropdownOpen] = useState(false);

  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<UserSchedule | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<UserSchedule | null>(null);
  const [toast, setToast] = useState<{ msg: string; undoable?: boolean } | null>(null);
  const [toastPaused, setToastPaused] = useState(false);

  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      setSchedules(loadSchedules());
    };
    const timer = window.setTimeout(sync, 0);
    const unsub = subscribeScheduleSync(sync);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!toast || toastPaused) return;
    const ms = toast.undoable ? 10000 : 2800;
    const id = window.setTimeout(() => setToast(null), ms);
    return () => window.clearTimeout(id);
  }, [toast, toastPaused]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpenId(null);
      }
    }
    if (menuOpenId) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpenId]);

  const handleSignIn = () => {
    signIn();
    setSchedules(loadSchedules());
  };

  const openCreateModal = () => {
    setNewName(`Option ${schedules.length + 1}`);
    setNewSemester("Fall 2026");
    setSemDropdownOpen(false);
    setCreateOpen(true);
  };

  const handleCreateSchedule = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created: UserSchedule = {
      id: `sched-${Date.now()}`,
      name: trimmed,
      semester: newSemester,
      classes: [],
      events: [],
      updatedAt: new Date().toISOString(),
    };
    const next = [created, ...schedules];
    saveSchedules(next);
    setSchedules(next);
    setCreateOpen(false);
    setNewName("");
    router.push(`/schedules/${created.id}`);
  };

  const handleConfirmRename = () => {
    if (!renameTarget) return;
    const trimmed = renameInput.trim();
    if (!trimmed) return;
    const next = schedules.map((s) =>
      s.id === renameTarget.id
        ? { ...s, name: trimmed, updatedAt: new Date().toISOString() }
        : s
    );
    saveSchedules(next);
    setSchedules(next);
    setRenameTarget(null);
    setToast({ msg: `Renamed schedule to "${trimmed}"` });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    pushScheduleHistory(`Deleted "${deleteTarget.name}"`, schedules);
    const next = schedules.filter((s) => s.id !== deleteTarget.id);
    saveSchedules(next);
    setSchedules(next);
    const deletedName = deleteTarget.name;
    setDeleteTarget(null);
    setToast({ msg: `Deleted "${deletedName}"`, undoable: true });
  };

  const handleUndo = () => {
    const restored = popScheduleHistory();
    if (restored) {
      setSchedules(loadSchedules());
      setToast({ msg: "Change undone. Your previous schedules are back." });
    }
  };

  const groupedBySemester = useMemo(() => {
    const map = new Map<string, UserSchedule[]>();
    for (const sched of schedules) {
      const arr = map.get(sched.semester) ?? [];
      arr.push(sched);
      map.set(sched.semester, arr);
    }
    return Array.from(map.entries());
  }, [schedules]);

  return (
    <div className="flex min-h-full w-full shrink-0 flex-col bg-[var(--background-color)]">
      <main className="flex-1 w-full px-6 py-6">
        <div
          ref={menuContainerRef}
          className="mx-auto mb-20 w-full max-w-[1136px]"
        >
          {/* Centered Hero — refined vertical rhythm & balanced display type */}
          <section className="mx-auto flex max-w-[600px] flex-col items-center px-4 pt-12 pb-10 text-center">
            <h1 className="m-0 mb-3 text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--heading-color)]">
              Welcome to PlanPlayground&apos;s Scheduler
            </h1>
            <p className="m-0 mb-6 max-w-[54ch] text-[16px] font-normal leading-[1.55] text-[var(--paragraph-color)]">
              Preview CUHK-SZ course sections on your real week, protect locked
              compulsory classes, compare options side by side, and prepare your
              registration checklist for SIS.
            </p>
            {signedIn ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex h-9 items-center gap-2 rounded-[6px] bg-[var(--blue-500)] px-4 text-[14px] font-medium leading-none text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
              >
                <PlusIcon size={15} />
                <span>Create a schedule</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex h-9 items-center gap-2 rounded-[6px] bg-[var(--blue-500)] px-4 text-[14px] font-medium leading-none text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
              >
                <span>Sign in</span>
                <ArrowRightIcon size={15} />
              </button>
            )}
          </section>

          {/* Signed-in Semester Sections & 250x300 Schedule Preview Cards (matching step_275_shot_1) */}
          {signedIn && groupedBySemester.length > 0 && (
            <div className="bt-anim-tab-fade flex flex-col gap-10">
              {groupedBySemester.map(([semester, items]) => (
                <section key={semester} className="flex flex-col gap-4">
                  {/* Semester Header with 32x32 orange circle icon */}
                  <div className="flex items-center gap-3 text-[14px] font-medium leading-none text-[var(--orange-500)]">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--orange-500)] text-white">
                      <CalendarIcon size={15} />
                    </span>
                    <span>{semester}</span>
                  </div>

                  {/* Refined 264x296 Schedule Cards so option section suffixes (#A/#B) never truncate */}
                  <div className="grid grid-cols-[repeat(auto-fill,264px)] gap-4">
                    {items.map((sched) => {
                      const isMenuOpen = menuOpenId === sched.id;
                      return (
                        <div
                          key={sched.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => router.push(`/schedules/${sched.id}`)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              router.push(`/schedules/${sched.id}`);
                            }
                          }}
                          className="group relative flex h-[296px] w-[264px] flex-col overflow-hidden rounded-[16px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-left transition-shadow hover:shadow-md cursor-pointer"
                        >
                          {/* Upper Mini Weekly Calendar Grid */}
                          <div className="relative flex-1 overflow-hidden bg-[var(--background-color)]">
                            <MiniCalendarPreview schedule={sched} />
                          </div>

                          {/* Card Footer */}
                          <div className="relative z-[2] flex items-center justify-between gap-2 border-t border-[var(--border-color)] bg-[var(--foreground-color)] px-4 py-3.5">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <h3 className="bt-course-heading m-0 truncate text-[15px] font-semibold leading-[1.3] text-[var(--heading-color)]">
                                  {sched.name}
                                </h3>
                              </div>
                              <p className="mt-1 mb-0 flex items-center gap-2 text-[13px] font-medium text-[var(--paragraph-color)] tabular-nums">
                                <span>
                                  {sched.classes.length}{" "}
                                  {sched.classes.length === 1 ? "class" : "classes"}
                                </span>
                                {sched.isActivePlan && (
                                  <span className="rounded bg-[var(--blue-500-20)] px-1.5 py-0.5 text-[12px] font-semibold leading-none text-[var(--blue-500)]">
                                    Active plan
                                  </span>
                                )}
                              </p>
                            </div>

                            {/* Hover-reveal 32x32 menu button */}
                            <div
                              className="relative"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label={`Options for ${sched.name}`}
                                onClick={() =>
                                  setMenuOpenId((prev) =>
                                    prev === sched.id ? null : sched.id
                                  )
                                }
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] transition-opacity cursor-pointer ${
                                  isMenuOpen
                                    ? "opacity-100"
                                    : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                }`}
                              >
                                <MoreHorizIcon size={16} />
                              </button>

                              {isMenuOpen && (
                                <div
                                  className="bt-anim-dropdown-up absolute right-0 bottom-[calc(100%+6px)] z-[40] min-w-[168px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1"
                                  style={{ boxShadow: "var(--menu-shadow)" }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMenuOpenId(null);
                                      setRenameTarget(sched);
                                      setRenameInput(sched.name);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-left text-[13px] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                                  >
                                    <EditPencilIcon size={14} />
                                    <span>Rename schedule</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMenuOpenId(null);
                                      setDeleteTarget(sched);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-left text-[13px] text-[var(--red-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                                  >
                                    <TrashIcon size={14} />
                                    <span>Delete schedule</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer theme={theme} onChangeTheme={setTheme} />

      {/* Create a Schedule Modal — exact match to step_277_shot_1_live-auth-sched-create-modal.png */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bt-create-sched-title"
          className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bt-anim-jump-in w-full max-w-[512px] overflow-visible rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
            style={{ boxShadow: "var(--tooltip-shadow)" }}
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[var(--border-color)] px-5 py-4">
              <div>
                <h2
                  id="bt-create-sched-title"
                  className="m-0 text-[16px] font-semibold leading-5 text-[var(--heading-color)]"
                >
                  Create a schedule
                </h2>
                <p className="mt-1 mb-0 text-[14px] text-[var(--paragraph-color)]">
                  Select the semester and enter a name
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setCreateOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
              >
                <CloseIcon size={14} />
              </button>
            </div>

            {/* Body */}
            <div className="flex flex-col gap-4 px-5 py-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--label-color)]">
                  Name
                </label>
                <input
                  type="text"
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCreateSchedule();
                  }}
                  className="h-9 w-[210px] max-w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--label-color)]">
                  Semester
                </label>
                <div className="relative w-fit">
                  <button
                    type="button"
                    onClick={() => setSemDropdownOpen((v) => !v)}
                    className="flex h-10 min-w-[140px] items-center justify-between gap-3 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] cursor-pointer"
                  >
                    <span>{newSemester}</span>
                    <span className="flex h-5 items-center border-l border-[var(--border-color)] pl-2.5 text-[var(--label-color)]">
                      <ChevronDownIcon size={14} />
                    </span>
                  </button>
                  {semDropdownOpen && (
                    <div
                      className="bt-anim-dropdown-down bt-thin-scrollbar absolute left-0 top-[calc(100%+4px)] z-[40] max-h-[200px] w-[170px] overflow-y-auto rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                      style={{ boxShadow: "var(--menu-shadow)" }}
                    >
                      {CATALOG_DATA.semesters.slice(0, 8).map((sem) => (
                        <button
                          key={sem}
                          type="button"
                          onClick={() => {
                            setNewSemester(sem);
                            setSemDropdownOpen(false);
                          }}
                          className={`w-full rounded-[4px] px-3 py-1.5 text-left text-[13px] cursor-pointer ${
                            newSemester === sem
                              ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                              : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                          }`}
                        >
                          {sem}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end border-t border-[var(--border-color)] px-5 py-4">
              <button
                type="button"
                disabled={!newName.trim()}
                onClick={handleCreateSchedule}
                className="inline-flex h-8 items-center gap-2 rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] disabled:opacity-50 cursor-pointer"
              >
                <span>Create</span>
                <ArrowRightIcon size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Schedule Modal */}
      {renameTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
          onClick={() => setRenameTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bt-anim-jump-in w-full max-w-[460px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
            style={{ boxShadow: "var(--tooltip-shadow)" }}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-5 py-4">
              <h2 className="m-0 text-[16px] font-semibold text-[var(--heading-color)]">
                Rename schedule
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setRenameTarget(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                <CloseIcon size={14} />
              </button>
            </div>
            <div className="px-5 py-5">
              <input
                type="text"
                autoFocus
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleConfirmRename();
                }}
                className="h-9 w-full rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[14px] text-[var(--heading-color)] outline-none focus:border-[var(--blue-500)]"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  !renameInput.trim() || renameInput.trim() === renameTarget.name
                }
                onClick={handleConfirmRename}
                className="inline-flex h-8 items-center rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] disabled:opacity-50 cursor-pointer"
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Schedule Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="bt-anim-fade fixed inset-0 z-[1200] flex items-center justify-center bg-[var(--background-color)]/90 p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bt-anim-jump-in w-full max-w-[440px] rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
            style={{ boxShadow: "var(--tooltip-shadow)" }}
          >
            <div className="border-b border-[var(--border-color)] px-5 py-4">
              <h2 className="m-0 text-[16px] font-semibold text-[var(--heading-color)]">
                Delete Schedule
              </h2>
            </div>
            <p className="m-0 px-5 py-4 text-[14px] leading-relaxed text-[var(--paragraph-color)]">
              This schedule will be permanently deleted and cannot be recovered.
            </p>
            <div className="flex justify-end gap-2 border-t border-[var(--border-color)] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
              >
                No, keep it
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="inline-flex h-8 items-center rounded-[4px] bg-[var(--red-500)] px-3 text-[13px] font-medium text-white hover:bg-[var(--red-600)] cursor-pointer"
              >
                Yes, delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          onMouseEnter={() => setToastPaused(true)}
          onMouseLeave={() => setToastPaused(false)}
          className="bt-anim-toast fixed right-5 bottom-5 z-[1100] flex items-center gap-3 rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-4 py-2.5 text-[13px] font-medium text-[var(--heading-color)] shadow-lg"
        >
          <span>{toast.msg}</span>
          {toast.undoable && (
            <button
              type="button"
              onClick={handleUndo}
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
