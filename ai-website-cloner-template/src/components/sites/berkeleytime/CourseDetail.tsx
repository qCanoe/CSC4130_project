"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  CatalogCourse,
  CourseDetailData,
  DetailTab,
} from "@/lib/berkeleytime/types";
import {
  buildEnrollmentUrlForCourse,
  buildGradesUrlForCourse,
} from "@/lib/berkeleytime/user-store";
import {
  formatComponentLabel,
  formatFinalExam,
  formatLocationName,
  formatMeetingTime,
  formatSectionBadge,
  formatUnits,
  getEnrollmentColorClass,
  getEnrollmentPercent,
  getGradeColorClass,
  getLetterGrade,
} from "@/lib/berkeleytime/utils";
import {
  ArmchairIcon,
  ArrowRightIcon,
  BellIcon,
  BookmarkIcon,
  CalendarPlusIcon,
  HashIcon,
  LockIcon,
  PersonIcon,
  ShareSquareIcon,
  VideoCameraIcon,
} from "./icons";
import { HoverTooltip } from "./HoverTooltip";
import { LocationHoverCard } from "./LocationHoverCard";
import { GradeChart } from "./GradeChart";
import { EnrollmentChart } from "./EnrollmentChart";

interface CourseDetailProps {
  course: CatalogCourse | null;
  detail: CourseDetailData | null;
  activeTab: DetailTab;
  bookmarked: boolean;
  notifying: boolean;
  inSchedule: boolean;
  onChangeTab: (tab: DetailTab) => void;
  onToggleBookmark: () => void;
  onToggleNotify: () => void;
  onToggleSchedule: () => void;
  onCopyLink: () => void;
  onRequireSignIn: (reason: string) => void;
  onSuggestEdit: () => void;
}

export function CourseDetail({
  course,
  detail,
  activeTab,
  bookmarked,
  notifying,
  inSchedule,
  onChangeTab,
  onToggleBookmark,
  onToggleNotify,
  onToggleSchedule,
  onCopyLink,
  onRequireSignIn,
  onSuggestEdit,
}: CourseDetailProps) {
  const [sectionGroup, setSectionGroup] = useState<string>("");
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<DetailTab, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });
  const [tabDirection, setTabDirection] = useState<{
    prev: DetailTab;
    current: DetailTab;
  }>({ prev: activeTab, current: activeTab });

  if (tabDirection.current !== activeTab) {
    setTabDirection({ prev: tabDirection.current, current: activeTab });
  }

  const TAB_ORDER: Record<DetailTab, number> = {
    overview: 0,
    sections: 1,
    ratings: 2,
    grades: 3,
    enrollment: 4,
  };
  const tabAnimClass =
    tabDirection.prev === tabDirection.current
      ? "bt-anim-tab-fade"
      : TAB_ORDER[tabDirection.current] > TAB_ORDER[tabDirection.prev]
      ? "bt-anim-tab-right"
      : "bt-anim-tab-left";

  // Measure active tab position for smooth sliding blue underline (matching _tabIndicator_5crgm_56)
  useLayoutEffect(() => {
    const update = () => {
      const activeEl = tabRefs.current[activeTab];
      const container = tabListRef.current;
      if (!activeEl || !container) return;
      const nextLeft = activeEl.offsetLeft + 8;
      const nextWidth = Math.max(0, activeEl.offsetWidth - 16);
      setIndicator((prev) =>
        prev.ready && prev.left === nextLeft && prev.width === nextWidth
          ? prev
          : { left: nextLeft, width: nextWidth, ready: true }
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [activeTab, course?.id]);

  const sectionGroups = useMemo(() => {
    if (!detail?.sections?.length) {
      return [] as Array<{
        code: string;
        label: string;
        items: CourseDetailData["sections"];
      }>;
    }
    const map = new Map<string, CourseDetailData["sections"]>();
    for (const sec of detail.sections) {
      const key = sec.component || "DIS";
      const arr = map.get(key) ?? [];
      arr.push(sec);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([code, items]) => ({
      code,
      label: formatComponentLabel(code),
      items,
    }));
  }, [detail]);

  const activeSectionGroup =
    sectionGroups.find((g) => g.code === sectionGroup) ?? sectionGroups[0] ?? null;

  if (!course || !detail) {
    return (
      <main
        aria-label="Course details"
        className="flex-1 min-w-0 h-full overflow-y-auto bg-[var(--foreground-color)]"
      />
    );
  }

  const sectionBadge = formatSectionBadge(course.number);
  const pct = getEnrollmentPercent(detail.enrolledCount, detail.maxEnroll);
  const avgGpa = detail.gradeDistribution?.average ?? course.allTimeAverageGrade;
  const letter = getLetterGrade(avgGpa);
  const article = letter && ["A", "F"].includes(letter[0]) ? "an" : "a";
  const primaryMeeting = detail.primaryMeetings[0];
  const locationText = formatLocationName(primaryMeeting?.location);
  const instructorsText =
    primaryMeeting?.instructors && primaryMeeting.instructors.length > 0
      ? primaryMeeting.instructors.join(", ")
      : "No Data";
  const hasReserved =
    detail.activeReservedMaxCount > 0 || detail.reservedSeats.length > 0;
  const ratingsCount = detail.ratingsCount || course.ratingsCount;
  const berkeleyCatalogUrl = `https://classes.berkeley.edu/content/${course.year}-${course.semester.toLowerCase()}-${course.subject.toLowerCase()}-${course.courseNumber.toLowerCase()}-${course.number}-lec-${course.number}`;

  const tabs: ReadonlyArray<{
    id: DetailTab;
    label: string;
    locked?: boolean;
    count?: number;
  }> = [
    { id: "overview", label: "Overview" },
    { id: "sections", label: "Sections" },
    { id: "ratings", label: "Ratings", locked: true, count: ratingsCount },
    { id: "grades", label: "Grades" },
    { id: "enrollment", label: "Enrollment" },
  ];

  return (
    <main
      aria-label={`${course.subject} ${course.courseNumber} details`}
      className="bt-thin-scrollbar flex-1 min-w-0 h-full overflow-y-auto bg-[var(--foreground-color)]"
    >
      <div className="mx-auto w-full max-w-[920px] px-6 pt-8 pb-16">
        {/* Course Header */}
        <div className="flex items-start justify-between gap-4">
          <h1 className="bt-course-heading m-0 text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--heading-color)]">
            <span>
              {course.subject} {course.courseNumber}
            </span>{" "}
            <span className="font-medium text-[var(--paragraph-color)]">
              {sectionBadge}
            </span>
          </h1>

          {/* Right Action Icon Buttons with authentic tooltips */}
          <div className="flex shrink-0 items-center gap-2">
            <HoverTooltip
              compact
              align="end"
              openDelay={240}
              content="Notify me when this class is about to be full"
            >
              <button
                type="button"
                aria-label="Notify me when this class is about to be full"
                aria-pressed={notifying}
                onClick={onToggleNotify}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-[4px] border cursor-pointer ${
                  notifying
                    ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                    : "border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                }`}
              >
                <BellIcon size={16} />
              </button>
            </HoverTooltip>

            <HoverTooltip compact align="end" openDelay={240} content="Add to schedule">
              <button
                type="button"
                aria-label="Add to schedule"
                aria-pressed={inSchedule}
                onClick={onToggleSchedule}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-[4px] border cursor-pointer ${
                  inSchedule
                    ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                    : "border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                }`}
              >
                <CalendarPlusIcon size={16} />
              </button>
            </HoverTooltip>

            <HoverTooltip compact align="end" openDelay={240} content="Bookmark class">
              <button
                type="button"
                aria-label="Bookmark class"
                aria-pressed={bookmarked}
                onClick={onToggleBookmark}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-[4px] border cursor-pointer ${
                  bookmarked
                    ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                    : "border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                }`}
              >
                <BookmarkIcon filled={bookmarked} size={16} />
              </button>
            </HoverTooltip>

            <HoverTooltip compact align="end" openDelay={240} content="Open in Berkeley Catalog">
              <a
                href={berkeleyCatalogUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open in Berkeley Catalog"
                onClick={() => onCopyLink()}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
              >
                <ShareSquareIcon size={16} />
              </a>
            </HoverTooltip>
          </div>
        </div>

        {/* Course Subtitle */}
        <p className="mt-1.5 mb-0 text-[15px] leading-snug text-[var(--description-color)]">
          {course.title}
        </p>

        {/* Key Metrics Row with authentic HoverCards */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[14px] leading-none">
          <HoverTooltip
            title="Enrollment"
            align="start"
            openDelay={220}
            content={
              <div className="flex flex-col gap-1">
                <div>
                  <span className={`font-medium ${getEnrollmentColorClass(pct)}`}>
                    {detail.enrolledCount}/{detail.maxEnroll}
                  </span>{" "}
                  students are enrolled in this class for this semester.
                </div>
                {detail.waitlistedCount > 0 && (
                  <div>
                    {detail.waitlistedCount}/
                    {detail.maxWaitlist || detail.waitlistedCount} students are on the waitlist.
                  </div>
                )}
                <div className="italic text-[var(--paragraph-color)]">
                  Updated 8 minutes ago.
                </div>
              </div>
            }
          >
            <Link
              href={buildEnrollmentUrlForCourse(
                course.subject,
                course.courseNumber,
                course.semester,
                course.year
              )}
              className={`font-medium no-underline hover:underline ${getEnrollmentColorClass(pct)}`}
            >
              {pct}% enrolled
              {detail.waitlistedCount > 0 ? ` (${detail.waitlistedCount} wl.)` : ""}
            </Link>
          </HoverTooltip>

          {letter && avgGpa !== null && (
            <HoverTooltip
              title="Average Grade"
              align="center"
              openDelay={220}
              content={
                <>
                  Students have received {article}{" "}
                  <span className={`font-medium ${getGradeColorClass(letter)}`}>
                    {letter} ({avgGpa.toFixed(3)})
                  </span>{" "}
                  in this course on average across all semesters this course has been offered.
                </>
              }
            >
              <Link
                href={buildGradesUrlForCourse(course.subject, course.courseNumber)}
                className={`font-semibold no-underline hover:underline ${getGradeColorClass(letter)}`}
              >
                {letter}
              </Link>
            </HoverTooltip>
          )}

          <span className="text-[var(--paragraph-color)]">
            {formatUnits(course.unitsMin, course.unitsMax)}
          </span>

          {detail.ccn && (
            <HoverTooltip
              compact
              align="center"
              openDelay={240}
              content={`Class Control Number (CCN): ${detail.ccn}`}
            >
              <span className="inline-flex items-center gap-1 text-[var(--label-color)] cursor-default">
                <HashIcon size={13} />
                <span className="tabular-nums">{detail.ccn}</span>
              </span>
            </HoverTooltip>
          )}

          {hasReserved && (
            <HoverTooltip
              interactive
              allowClickToggle
              align="start"
              openDelay={160}
              closeDelay={180}
              maxWidth={360}
              content={
                <div className="w-[336px] max-w-[85vw]">
                  <div className="px-3.5 pt-3 pb-2 text-[13px] font-semibold text-[var(--heading-color)]">
                    This class has reserved seating
                  </div>
                  <div className="flex flex-col gap-2 px-3.5 pb-3">
                    {detail.reservedSeats.length > 0 ? (
                      detail.reservedSeats.map((rs, idx) => (
                        <div
                          key={`${rs.group}-${idx}`}
                          className="flex items-center justify-between gap-3 text-[13px]"
                        >
                          <span className="text-[var(--secondary-color)] leading-snug">
                            {rs.group}
                          </span>
                          <span className="shrink-0 rounded-[4px] bg-[var(--button-hover-color)] px-2 py-1 text-[12px] font-medium tabular-nums text-[var(--paragraph-color)]">
                            {rs.enrolled}/{rs.maxEnroll} enrolled
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="text-[var(--secondary-color)]">
                          Priority Enrollment Seats
                        </span>
                        <span className="shrink-0 rounded-[4px] bg-[var(--button-hover-color)] px-2 py-1 text-[12px] font-medium tabular-nums text-[var(--paragraph-color)]">
                          {detail.activeReservedMaxCount} reserved
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              }
            >
              <button
                type="button"
                className="inline-flex items-center gap-1.5 font-medium text-[var(--bt-rsvd-orange)] transition-opacity hover:opacity-80 cursor-pointer"
              >
                <ArmchairIcon size={14} />
                <span>Reserved Seating</span>
              </button>
            </HoverTooltip>
          )}
        </div>

        {/* Detail Navigation Tabs with sliding blue indicator & hover pills */}
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="Course detail sections"
          className="bt-no-scrollbar relative mt-6 flex items-center gap-1 overflow-x-auto border-b border-[var(--border-color)] pb-2"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const tabButton = (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  if (tab.locked) {
                    onRequireSignIn(
                      "Log in with your UC Berkeley account to view ratings and reviews from other students."
                    );
                  } else {
                    onChangeTab(tab.id);
                  }
                }}
                className={`relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 text-[14px] font-medium hover:bg-[var(--button-hover-color)] cursor-pointer ${
                  isActive
                    ? "text-[var(--heading-color)]"
                    : "text-[var(--paragraph-color)] hover:text-[var(--heading-color)]"
                }`}
              >
                {tab.locked && (
                  <LockIcon size={13} className="text-[var(--paragraph-color)]" />
                )}
                <span>{tab.label}</span>
                {typeof tab.count === "number" && tab.count > 0 && (
                  <span className="ml-0.5 rounded-[4px] bg-[var(--blue-500)] px-1.5 py-[2px] text-[11px] font-semibold leading-none text-white tabular-nums">
                    {tab.count}
                  </span>
                )}
              </button>
            );

            if (tab.locked) {
              return (
                <HoverTooltip
                  key={tab.id}
                  title="Locked Content"
                  align="center"
                  openDelay={220}
                  content="Log in to view ratings from other students."
                >
                  {tabButton}
                </HoverTooltip>
              );
            }

            return tabButton;
          })}

          {/* Sliding Active Blue Bar Indicator */}
          {indicator.ready && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[var(--blue-500)] transition-[transform,width] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: indicator.width,
                transform: `translateX(${indicator.left}px)`,
              }}
            />
          )}
        </div>

        {/* Active Tab Content with directional slide-fade transition */}
        <div key={`${course.id}-${activeTab}`} className={`${tabAnimClass} pt-6`}>
          {activeTab === "overview" && (
            <div className="flex flex-col gap-6">
              {/* Time / Location / Instructor Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-0">
                <div className="sm:pr-5">
                  <div className="text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                    Time
                  </div>
                  <div className="mt-1 text-[14px] leading-relaxed text-[var(--paragraph-color)]">
                    {formatMeetingTime(primaryMeeting)}
                  </div>
                </div>

                <div className="sm:border-l sm:border-[var(--border-color)] sm:px-5">
                  <div className="text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                    Location
                  </div>
                  <div className="mt-1 text-[14px] leading-relaxed">
                    {locationText !== "No Data" ? (
                      <LocationHoverCard location={locationText} />
                    ) : (
                      <span className="text-[var(--paragraph-color)]">No Data</span>
                    )}
                  </div>
                </div>

                <div className="sm:border-l sm:border-[var(--border-color)] sm:pl-5">
                  <div className="text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                    Instructor
                  </div>
                  <div className="mt-1 text-[14px] leading-relaxed text-[var(--paragraph-color)]">
                    {instructorsText}
                  </div>
                </div>
              </div>

              {/* Description */}
              {detail.description && (
                <section>
                  <h2 className="m-0 mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                    Description
                  </h2>
                  <p className="m-0 text-[14px] leading-[1.6] text-[var(--paragraph-color)]">
                    {detail.description}
                  </p>
                </section>
              )}

              {/* Prerequisites */}
              {detail.prerequisites && (
                <section>
                  <h2 className="m-0 mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                    Prerequisites
                  </h2>
                  <p className="m-0 text-[14px] leading-[1.6] text-[var(--paragraph-color)]">
                    {detail.prerequisites}
                  </p>
                </section>
              )}

              {/* Class Notes */}
              {detail.classNotes.length > 0 && (
                <section>
                  <h2 className="m-0 mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                    Class Notes
                  </h2>
                  <div className="flex flex-col gap-2">
                    {detail.classNotes.map((note, idx) => (
                      <p
                        key={idx}
                        className="m-0 whitespace-pre-line text-[14px] leading-[1.6] text-[var(--paragraph-color)]"
                      >
                        {note.trim()}
                      </p>
                    ))}
                  </div>
                </section>
              )}

              {/* Final Exam */}
              <section>
                <h2 className="m-0 mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                  Final Exam
                </h2>
                <p className="m-0 text-[14px] leading-[1.6] text-[var(--paragraph-color)]">
                  {formatFinalExam(detail.finalExam)}
                </p>
              </section>

              {/* User-Submitted Class Requirements */}
              <section className="flex flex-col gap-2">
                <h2 className="m-0 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
                  User-Submitted Class Requirements
                </h2>
                <div className="flex flex-col gap-1.5 text-[14px] text-[var(--paragraph-color)]">
                  <div className="inline-flex items-center gap-2">
                    <PersonIcon size={15} className="shrink-0 text-[var(--paragraph-color)]" />
                    <span>
                      {detail.attendance
                        ? detail.attendance.required
                          ? "Attendance Required"
                          : "Attendance Not Required"
                        : "Attendance Info Unavailable"}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2">
                    <VideoCameraIcon size={15} className="shrink-0 text-[var(--paragraph-color)]" />
                    <span>
                      {detail.recording
                        ? detail.recording.recorded
                          ? "Lectures Recorded"
                          : "Lectures Not Recorded"
                        : "Recording Info Unavailable"}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSuggestEdit}
                  className="mt-1 inline-flex w-fit items-center gap-1 text-[14px] font-medium text-[var(--blue-500)] hover:text-[var(--blue-hover)] cursor-pointer"
                >
                  <span>Look inaccurate? Suggest an edit</span>
                  <ArrowRightIcon size={14} />
                </button>
              </section>
            </div>
          )}

          {activeTab === "sections" && (
            <div className="flex flex-col gap-4">
              {sectionGroups.length === 0 ? (
                <div className="rounded-[8px] border border-[var(--border-color)] px-6 py-12 text-center">
                  <p className="m-0 text-[15px] font-medium text-[var(--heading-color)]">
                    No secondary sections
                  </p>
                  <p className="mt-1.5 mb-0 text-[14px] text-[var(--paragraph-color)]">
                    This class does not list separate discussion or laboratory sections.
                  </p>
                </div>
              ) : (
                <>
                  {/* Component Sub-tabs (Discussion, Laboratory, etc.) */}
                  <div className="flex items-center gap-2">
                    {sectionGroups.map((grp) => {
                      const active = activeSectionGroup?.code === grp.code;
                      return (
                        <button
                          key={grp.code}
                          type="button"
                          onClick={() => setSectionGroup(grp.code)}
                          className={`rounded-[6px] px-3 py-1.5 text-[13px] font-medium cursor-pointer ${
                            active
                              ? "bg-[var(--button-hover-color)] text-[var(--heading-color)]"
                              : "text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                          }`}
                        >
                          {grp.label} ({grp.items.length})
                        </button>
                      );
                    })}
                  </div>

                  {/* Sections Table */}
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-[640px] border-collapse table-fixed">
                      <thead>
                        <tr className="border-b border-[var(--border-color)]">
                          <th className="w-[64px] px-2 py-2.5 text-left text-[14px] font-semibold text-[var(--heading-color)]">
                            Section
                          </th>
                          <th className="w-[148px] px-2 py-2.5 text-left text-[14px] font-semibold text-[var(--heading-color)]">
                            Time
                          </th>
                          <th className="w-[155px] px-2 py-2.5 text-left text-[14px] font-semibold text-[var(--heading-color)]">
                            Location
                          </th>
                          <th className="w-[165px] px-2 py-2.5 text-left text-[14px] font-semibold text-[var(--heading-color)]">
                            Instructor
                          </th>
                          <th className="w-[145px] px-2 py-2.5 text-left text-[14px] font-semibold text-[var(--heading-color)]">
                            Enrollment
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeSectionGroup?.items.map((sec) => {
                          const m = sec.meetings[0];
                          const sPct = getEnrollmentPercent(sec.enrolled, sec.maxEnroll);
                          const loc = formatLocationName(m?.location);
                          const ins =
                            m?.instructors && m.instructors.length > 0
                              ? m.instructors.join(", ")
                              : "No Data";
                          return (
                            <tr
                              key={sec.sectionId}
                              className="border-b border-[var(--border-color)] last:border-b-0"
                            >
                              <td className="px-2 py-3.5 align-top text-[14px] font-medium text-[var(--heading-color)] tabular-nums">
                                {sec.number}
                                <div className="mt-0.5 text-[12px] font-normal text-[var(--label-color)]">
                                  #{sec.sectionId}
                                </div>
                              </td>
                              <td className="px-2 py-3.5 align-top text-[14px] text-[var(--paragraph-color)]">
                                {formatMeetingTime(m)}
                              </td>
                              <td className="px-2 py-3.5 align-top text-[14px]">
                                {loc !== "No Data" ? (
                                  <LocationHoverCard location={loc} className="font-medium" />
                                ) : (
                                  <span className="text-[var(--paragraph-color)]">No Data</span>
                                )}
                              </td>
                              <td className="px-2 py-3.5 align-top text-[14px] text-[var(--paragraph-color)]">
                                {ins}
                              </td>
                              <td className="px-2 py-3.5 align-top text-[14px]">
                                <span className={`font-medium ${getEnrollmentColorClass(sPct)}`}>
                                  {sPct}%
                                  {sec.waitlisted > 0 ? ` (${sec.waitlisted} wl.)` : ""}
                                </span>
                                <div className="mt-0.5 text-[12px] text-[var(--label-color)] tabular-nums">
                                  {sec.enrolled}/{sec.maxEnroll} enrolled
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "grades" && (
            <GradeChart
              gradeDistribution={detail.gradeDistribution}
              subject={course.subject}
              courseNumber={course.courseNumber}
            />
          )}

          {activeTab === "enrollment" && (
            <EnrollmentChart
              history={detail.enrollmentHistory}
              semesterLabel={`${course.semester} ${course.year}`}
              subject={course.subject}
              courseNumber={course.courseNumber}
            />
          )}
        </div>
      </div>
    </main>
  );
}
