"use client";

import Link from "next/link";
import type { ComputedGradeSeries } from "@/lib/berkeleytime/analytics-utils";
import { computeGradePercentile } from "@/lib/berkeleytime/analytics-utils";
import {
  buildEnrollmentUrlForCourse,
  findCatalogCourseUrlByCode,
} from "@/lib/berkeleytime/user-store";
import { getGradeColorClass, getLetterGrade } from "@/lib/berkeleytime/utils";
import { ArrowUpRightIcon } from "./icons";

interface GradesDataBoardProps {
  selectedSeries: ComputedGradeSeries | null;
  hoveredGrade: string | null;
}

export function GradesDataBoard({
  selectedSeries,
  hoveredGrade,
}: GradesDataBoardProps) {
  const courseLetter = selectedSeries
    ? getLetterGrade(selectedSeries.courseAverage)
    : null;
  const sectionLetter = selectedSeries
    ? getLetterGrade(selectedSeries.sectionAverage)
    : null;

  const percentileInfo =
    selectedSeries && hoveredGrade
      ? computeGradePercentile(selectedSeries, hoveredGrade)
      : null;

  const metadataLabel = selectedSeries
    ? `${selectedSeries.semester ?? "All Semesters"} • ${selectedSeries.instructor ?? "All Instructors"}`
    : "No Semester or Instructor Data";

  return (
    <aside className="flex-[0_1_320px] w-[clamp(260px,24vw,360px)] min-w-[260px] max-[1000px]:flex-none max-[1000px]:w-full max-[1000px]:min-w-0 max-[1000px]:pl-16 max-[640px]:pl-0">
      {/* Desktop Class Info Header (> 1000px) */}
      <div className="flex flex-col gap-1.5 border-b border-[var(--border-color)] pb-4 max-[1000px]:hidden">
        <div className="flex items-center gap-2.5">
          <span
            className="h-3 w-3 shrink-0 rounded-[2px] transition-colors duration-150"
            style={{
              backgroundColor: selectedSeries ? selectedSeries.color : "#aaaaaa",
            }}
          />
          <h2 className="bt-course-heading m-0 text-[18px] font-semibold leading-[1.3] text-[var(--heading-color)]">
            {selectedSeries ? (
              <Link
                href={findCatalogCourseUrlByCode(selectedSeries.course.code)}
                className="text-inherit no-underline hover:underline"
              >
                {selectedSeries.course.code}
              </Link>
            ) : (
              "No Class Selected"
            )}
          </h2>
        </div>

        <p className="m-0 text-[14px] leading-[1.5] text-[var(--description-color)]">
          {selectedSeries ? selectedSeries.course.title : "Select a CUHK-SZ course above to inspect averages"}
        </p>

        {selectedSeries && (
          <p className="m-0 text-[13px] leading-[1.45] text-[var(--paragraph-color)]">
            {metadataLabel}
          </p>
        )}
      </div>

      {/* Compact Title Row (<= 1000px) */}
      <div className="hidden max-[1000px]:flex flex-wrap items-center gap-2.5 mb-3">
        <span
          className="h-3 w-3 shrink-0 rounded-[2px]"
          style={{
            backgroundColor: selectedSeries ? selectedSeries.color : "#aaaaaa",
          }}
        />
        <span className="bt-course-heading text-[16px] font-semibold text-[var(--heading-color)]">
          {selectedSeries ? selectedSeries.course.code : "No Class Selected"}
        </span>
        <span className="text-[14px] text-[var(--paragraph-color)]">
          {metadataLabel}
        </span>
      </div>

      {/* Metrics Group */}
      <div className="mt-6 flex flex-col gap-4 max-[1000px]:mt-0 max-[1000px]:flex-row max-[1000px]:flex-wrap max-[1000px]:gap-6">
        {/* Course Average */}
        <div className="flex flex-col gap-0.5">
          <span className="text-[14px] font-medium text-[var(--heading-color)]">
            Course Average
          </span>
          {selectedSeries && courseLetter && selectedSeries.courseAverage !== null ? (
            <span className="text-[14px] tabular-nums text-[var(--paragraph-color)]">
              <span className={`font-semibold ${getGradeColorClass(courseLetter)}`}>
                {courseLetter}
              </span>{" "}
              ({selectedSeries.courseAverage.toFixed(3)})
            </span>
          ) : (
            <span className="text-[14px] text-[var(--paragraph-color)]">
              No data
            </span>
          )}
        </div>

        {/* Section Average */}
        <div className="flex flex-col gap-0.5">
          <span className="text-[14px] font-medium text-[var(--heading-color)]">
            Section Average
          </span>
          {selectedSeries && sectionLetter && selectedSeries.sectionAverage !== null ? (
            <span className="text-[14px] tabular-nums text-[var(--paragraph-color)]">
              <span className={`font-semibold ${getGradeColorClass(sectionLetter)}`}>
                {sectionLetter}
              </span>{" "}
              ({selectedSeries.sectionAverage.toFixed(3)})
            </span>
          ) : (
            <span className="text-[14px] text-[var(--paragraph-color)]">
              No data
            </span>
          )}
        </div>

        {/* Dynamic Hovered Grade Percentile Block (appears when selected & hovering a bar) */}
        {percentileInfo && hoveredGrade && (
          <div className="bt-anim-fade flex flex-col gap-0.5">
            <span className="text-[14px] font-medium text-[var(--heading-color)]">
              {percentileInfo.rangeLabel}
            </span>
            <span className="text-[14px] tabular-nums text-[var(--paragraph-color)]">
              <span className={`font-semibold ${getGradeColorClass(hoveredGrade)}`}>
                {hoveredGrade}
              </span>{" "}
              ({percentileInfo.count.toLocaleString()}/
              {percentileInfo.denominator.toLocaleString()},{" "}
              {percentileInfo.pct.toFixed(1)}%)
            </span>
          </div>
        )}
      </div>

      {/* Subtle Cross-Tab Deep Links when a course is selected */}
      {selectedSeries && (
        <div className="mt-5 flex flex-wrap items-center gap-3 max-[1000px]:mt-3">
          <Link
            href={findCatalogCourseUrlByCode(selectedSeries.course.code)}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--blue-500)] no-underline hover:underline"
          >
            <span>Open in Catalog</span>
            <ArrowUpRightIcon size={12} />
          </Link>
          <Link
            href={buildEnrollmentUrlForCourse(
              selectedSeries.course.subject,
              selectedSeries.course.courseNumber
            )}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)] hover:underline"
          >
            <span>Enrollment trends</span>
            <ArrowUpRightIcon size={12} />
          </Link>
        </div>
      )}
    </aside>
  );
}
