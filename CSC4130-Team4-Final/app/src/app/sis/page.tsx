"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  createDefaultSchedules,
  getActiveSchedule,
  getScheduleUnits,
  loadReleasedSeats,
  loadSchedules,
  type UserSchedule,
} from "@/lib/berkeleytime/scheduler-store";
import { getSeatSummary, getSisWindow } from "@/lib/berkeleytime/plan-logic";
import {
  formatLocationName,
  formatMeetingTime,
  formatSectionBadge,
} from "@/lib/berkeleytime/format-utils";
import {
  getCatalogCourseById,
  getCourseDetail,
} from "@/lib/berkeleytime/catalog-store";
import {
  ArrowLeftIcon,
  CheckIcon,
  InfoCircleIcon,
  LockIcon,
} from "@/components/sites/berkeleytime/icons";

function SimulatedSisInner() {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("scheduleId");

  const [schedules, setSchedules] = useState<UserSchedule[]>(() => createDefaultSchedules());
  const [releasedSeats, setReleasedSeats] = useState<Record<string, number>>({});
  const [registeredIds, setRegisteredIds] = useState<Record<string, "enrolled" | "waitlisted">>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSchedules(loadSchedules());
      setReleasedSeats(loadReleasedSeats());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const schedule = useMemo(() => {
    if (requestedId) {
      return schedules.find((s) => s.id === requestedId) ?? getActiveSchedule(schedules);
    }
    return getActiveSchedule(schedules);
  }, [schedules, requestedId]);

  const sisWindow = getSisWindow(schedule?.semester ?? "Fall 2026");
  const totalUnits = schedule ? getScheduleUnits(schedule) : 0;

  const items = useMemo(() => {
    if (!schedule) return [];
    return schedule.classes
      .filter((e) => !e.hidden)
      .map((entry) => {
        const course = getCatalogCourseById(entry.courseId);
        if (!course) return null;
        const detail = getCourseDetail(course);
        const seats = getSeatSummary(course, detail, releasedSeats);
        return { entry, course, detail, seats };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [schedule, releasedSeats]);

  const handleSimulateAction = (courseId: string, isFull: boolean) => {
    setRegisteredIds((prev) => ({
      ...prev,
      [courseId]: isFull ? "waitlisted" : "enrolled",
    }));
  };

  return (
    <div className="bt-thin-scrollbar flex-1 overflow-y-auto bg-[var(--background-color)] px-6 py-8">
      <div className="mx-auto w-full max-w-[920px] flex flex-col gap-6">
        {/* Explicit Prototype Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--amber-500)]/40 bg-[var(--amber-500)]/10 px-4 py-3 text-[13px] text-[var(--heading-color)]">
          <div className="flex items-start gap-2.5">
            <InfoCircleIcon size={16} className="mt-0.5 shrink-0 text-[var(--amber-500)]" />
            <div>
              <strong>Simulated CUHK-SZ SIS Portal (Prototype Only)</strong>
              <p className="mt-0.5 mb-0 text-[12px] text-[var(--secondary-color)]">
                This page demonstrates the handoff from PlanPlayground to the university&apos;s
                Student Information System. No real university enrollment occurs.
              </p>
            </div>
          </div>
          <Link
            href={schedule ? `/schedules/${schedule.id}` : "/schedules"}
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[13px] font-medium text-[var(--heading-color)] no-underline hover:bg-[var(--button-hover-color)]"
          >
            <ArrowLeftIcon size={13} />
            <span>Back to PlanPlayground</span>
          </Link>
        </div>

        {/* SIS Header Card */}
        <div className="rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
                CUHK-SZ Student Information System · Enrollment Cart (Simulated)
              </div>
              <h1 className="mt-1 mb-0 text-[22px] font-bold tracking-[-0.02em] text-[var(--heading-color)]">
                {schedule?.name ?? "Fall 2026 Plan"}
              </h1>
              <p className="mt-1 mb-0 text-[13px] text-[var(--paragraph-color)]">
                Term: <strong>{schedule?.semester ?? "Fall 2026"}</strong> · Registration Window:{" "}
                <strong>{sisWindow.window}</strong> (sample) · {items.length} classes, {totalUnits}{" "}
                units
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const next: Record<string, "enrolled" | "waitlisted"> = {};
                for (const it of items) {
                  next[it.course.id] = it.seats.isFull ? "waitlisted" : "enrolled";
                }
                setRegisteredIds(next);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-[var(--blue-500)] px-4 text-[13px] font-medium text-white hover:bg-[var(--blue-hover)] cursor-pointer"
            >
              <CheckIcon size={14} />
              <span>Simulate Submit All</span>
            </button>
          </div>
        </div>

        {/* Courses Table */}
        <div className="overflow-hidden rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]">
          <div className="border-b border-[var(--border-color)] bg-[var(--backdrop-color)] px-5 py-3 text-[12px] font-semibold uppercase tracking-wide text-[var(--label-color)]">
            Planned sections ready for SIS registration
          </div>
          <div className="divide-y divide-[var(--border-color)]">
            {items.map(({ entry, course, detail, seats }) => {
              const status = registeredIds[course.id];
              return (
                <div
                  key={course.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-[var(--heading-color)]">
                        {course.subject} {course.courseNumber} {formatSectionBadge(course.number)}
                      </span>
                      {entry.locked && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--button-hover-color)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--secondary-color)]">
                          <LockIcon size={10} /> Locked compulsory
                        </span>
                      )}
                      {detail.ccn && (
                        <span className="text-[12px] text-[var(--label-color)] tabular-nums">
                          Class #{detail.ccn}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[13px] text-[var(--description-color)]">
                      {course.title}
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--paragraph-color)]">
                      {formatMeetingTime(detail.primaryMeetings[0])} ·{" "}
                      {formatLocationName(detail.primaryMeetings[0]?.location)} · {course.unitsMax}{" "}
                      units
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-[4px] px-2 py-1 text-[12px] font-medium tabular-nums ${
                        seats.isFull
                          ? "bg-[var(--red-500)]/15 text-[var(--red-500)]"
                          : seats.isLowSeats
                            ? "bg-[var(--amber-500)]/15 text-[var(--amber-500)]"
                            : "bg-[var(--emerald-500)]/15 text-[var(--emerald-600)]"
                      }`}
                    >
                      {seats.label}
                    </span>

                    {status ? (
                      <span
                        className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-[12px] font-semibold ${
                          status === "enrolled"
                            ? "bg-[var(--emerald-500)]/15 text-[var(--emerald-600)]"
                            : "bg-[var(--amber-500)]/15 text-[var(--amber-500)]"
                        }`}
                      >
                        <CheckIcon size={13} />
                        {status === "enrolled" ? "Simulated Enrolled" : "Simulated Waitlist"}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSimulateAction(course.id, seats.isFull)}
                        className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[12px] font-medium text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                      >
                        {seats.isFull ? "Simulate Waitlist" : "Simulate Enroll"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SimulatedSisPage() {
  return (
    <Suspense fallback={<div className="flex-1 bg-[var(--background-color)]" />}>
      <SimulatedSisInner />
    </Suspense>
  );
}
