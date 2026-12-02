"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ANALYTICS_COURSES,
  MAX_COMPARE_SERIES,
  computeGradeDistributionForSlice,
  decodeGradeInputParam,
  encodeGradeInputParam,
  formatAverageGradeTooltip,
  getCourseInstructors,
  getCourseSemesters,
  pickNextSeriesColor,
  type AnalyticsCourse,
  type ComputedGradeSeries,
} from "@/lib/berkeleytime/analytics-utils";
import { getGradeColorClass, getLetterGrade } from "@/lib/berkeleytime/utils";
import { AnalyticsCombobox, type ComboboxOption } from "./AnalyticsCombobox";
import { GradesDataBoard } from "./GradesDataBoard";
import { GradesDistributionChart } from "./GradesDistributionChart";
import { HoverTooltip } from "./HoverTooltip";
import { BtEyeIcon, TrashIcon } from "./icons";

type FilterMode = "instructor" | "semester";

const MODE_OPTIONS: ComboboxOption[] = [
  { value: "instructor", label: "By Instructor" },
  { value: "semester", label: "By Semester" },
];

function makeSeriesId(
  courseCode: string,
  semester: string | null,
  instructor: string | null
): string {
  return `${courseCode}::${semester ?? "ALL"}::${instructor ?? "ALL"}`;
}

function buildComputedSeries(
  course: AnalyticsCourse,
  mode: FilterMode,
  semester: string | null,
  instructor: string | null,
  color: string
): ComputedGradeSeries {
  const calc = computeGradeDistributionForSlice(course, semester, instructor);
  return {
    id: makeSeriesId(course.code, semester, instructor),
    course,
    mode,
    semester,
    instructor,
    color,
    hidden: false,
    ...calc,
  };
}

export function GradesPageClient() {
  const searchParams = useSearchParams();

  // Selector bar state
  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>("instructor");
  const [selectedInstructor, setSelectedInstructor] = useState<string | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<string | null>(null);

  // Active series & interaction state
  const [seriesList, setSeriesList] = useState<ComputedGradeSeries[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [hoveredGrade, setHoveredGrade] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  // Hydrate initial courses from ?input=... query parameters
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const inputs = searchParams.getAll("input");
    if (inputs.length === 0) return;

    const loaded: ComputedGradeSeries[] = [];
    for (const raw of inputs) {
      if (loaded.length >= MAX_COMPARE_SERIES) break;
      const decoded = decodeGradeInputParam(raw);
      if (!decoded) continue;
      const id = makeSeriesId(
        decoded.course.code,
        decoded.semester,
        decoded.instructor
      );
      if (loaded.some((s) => s.id === id)) continue;
      const color = pickNextSeriesColor(loaded.map((s) => s.color));
      loaded.push(
        buildComputedSeries(
          decoded.course,
          decoded.mode,
          decoded.semester,
          decoded.instructor,
          color
        )
      );
    }

    if (loaded.length > 0) {
      const timer = window.setTimeout(() => {
        setSeriesList(loaded);
        if (loaded.length === 1) {
          setSelectedCardId(loaded[0].id);
        }
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams]);

  // Sync URL query params whenever seriesList changes
  const syncUrlParams = (nextList: ComputedGradeSeries[]) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    for (const s of nextList) {
      params.append("input", encodeGradeInputParam(s));
    }
    const qs = params.toString();
    const nextUrl = qs ? `/grades?${qs}` : "/grades";
    window.history.replaceState(null, "", nextUrl);
  };

  const selectedCourse = useMemo(
    () => ANALYTICS_COURSES.find((c) => c.code === selectedCourseCode) ?? null,
    [selectedCourseCode]
  );

  const courseOptions: ComboboxOption[] = useMemo(
    () =>
      ANALYTICS_COURSES.map((c) => ({
        value: c.code,
        label: c.code,
        searchText: `${c.code} ${c.subject}${c.courseNumber} ${c.title}`,
      })),
    []
  );

  const instructorOptions: ComboboxOption[] = useMemo(() => {
    if (!selectedCourse) return [];
    const semFilter =
      filterMode === "semester" && selectedSemester && selectedSemester !== "ALL"
        ? selectedSemester
        : null;
    const names = getCourseInstructors(selectedCourse, semFilter);
    return [
      { value: "ALL", label: "All Instructors" },
      ...names.map((n) => ({ value: n, label: n })),
    ];
  }, [selectedCourse, filterMode, selectedSemester]);

  const semesterOptions: ComboboxOption[] = useMemo(() => {
    if (!selectedCourse) return [];
    const instFilter =
      filterMode === "instructor" && selectedInstructor && selectedInstructor !== "ALL"
        ? selectedInstructor
        : null;
    const terms = getCourseSemesters(selectedCourse, instFilter);
    return [
      { value: "ALL", label: "All Semesters" },
      ...terms.map((t) => ({ value: t, label: t })),
    ];
  }, [selectedCourse, filterMode, selectedInstructor]);

  const atLimit = seriesList.length >= MAX_COMPARE_SERIES;

  const canAddCourse = useMemo(() => {
    if (atLimit || !selectedCourse) return false;
    if (!selectedInstructor || !selectedSemester) return false;
    const candidateId = makeSeriesId(
      selectedCourse.code,
      selectedSemester === "ALL" ? null : selectedSemester,
      selectedInstructor === "ALL" ? null : selectedInstructor
    );
    return !seriesList.some((s) => s.id === candidateId);
  }, [atLimit, selectedCourse, selectedInstructor, selectedSemester, seriesList]);

  const handleSelectCourse = (code: string | null) => {
    setSelectedCourseCode(code);
    setSelectedInstructor(null);
    setSelectedSemester(null);
  };

  const handleSelectMode = (nextMode: string | null) => {
    if (nextMode !== "instructor" && nextMode !== "semester") return;
    setFilterMode(nextMode);
    setSelectedInstructor(null);
    setSelectedSemester(null);
  };

  const handleSelectInstructor = (val: string | null) => {
    setSelectedInstructor(val);
    if (filterMode === "instructor") {
      if (val === "ALL") {
        setSelectedSemester("ALL");
      } else {
        setSelectedSemester(null);
      }
    }
  };

  const handleSelectSemester = (val: string | null) => {
    setSelectedSemester(val);
    if (filterMode === "semester") {
      if (val === "ALL") {
        setSelectedInstructor("ALL");
      } else {
        setSelectedInstructor(null);
      }
    }
  };

  const handleAddCourse = () => {
    if (!canAddCourse || !selectedCourse) return;
    const semesterVal = selectedSemester === "ALL" ? null : selectedSemester;
    const instructorVal = selectedInstructor === "ALL" ? null : selectedInstructor;
    const color = pickNextSeriesColor(seriesList.map((s) => s.color));
    const entry = buildComputedSeries(
      selectedCourse,
      filterMode,
      semesterVal,
      instructorVal,
      color
    );
    const nextList = [...seriesList, entry];
    setSeriesList(nextList);
    syncUrlParams(nextList);

    if (nextList.length === 1) {
      setSelectedCardId(entry.id);
    } else {
      setSelectedCardId(null);
    }

    setSelectedInstructor(null);
    setSelectedSemester(null);
  };

  const handleToggleVisibility = (id: string) => {
    setSeriesList((prev) =>
      prev.map((s) => (s.id === id ? { ...s, hidden: !s.hidden } : s))
    );
  };

  const handleRemoveCourse = (id: string) => {
    const nextList = seriesList.filter((s) => s.id !== id);
    setSeriesList(nextList);
    syncUrlParams(nextList);
    if (selectedCardId === id) {
      setSelectedCardId(null);
    }
    if (nextList.length === 0) {
      setHoveredGrade(null);
    }
  };

  const selectedSeries = useMemo(
    () => seriesList.find((s) => s.id === selectedCardId) ?? null,
    [seriesList, selectedCardId]
  );

  const instructorDropdown = (
    <AnalyticsCombobox
      key="grades-instructor"
      value={selectedInstructor}
      options={instructorOptions}
      placeholder="Select instructors"
      searchPlaceholder="Search instructors..."
      disabled={
        atLimit ||
        !selectedCourse ||
        (filterMode === "semester" && !selectedSemester)
      }
      onChange={handleSelectInstructor}
      className="flex-[1_1_220px] min-w-[190px]"
      ariaLabel="Select instructors"
    />
  );

  const semesterDropdown = (
    <AnalyticsCombobox
      key="grades-semester"
      value={selectedSemester}
      options={semesterOptions}
      placeholder="Select semesters"
      searchPlaceholder="Search semesters..."
      disabled={
        atLimit ||
        !selectedCourse ||
        (filterMode === "instructor" && !selectedInstructor)
      }
      onChange={handleSelectSemester}
      className="flex-[1_1_220px] min-w-[190px]"
      ariaLabel="Select semesters"
    />
  );

  return (
    <main className="flex min-h-full w-full shrink-0 flex-col p-6 max-[640px]:p-4">
      {/* Top 4-Dropdown Selector Bar + Add Course Button */}
      <div className="flex flex-wrap items-center gap-3">
        <AnalyticsCombobox
          value={selectedCourseCode}
          options={courseOptions}
          placeholder="Select a class"
          searchPlaceholder="Search classes"
          groupHeading="CATALOG"
          clearable
          disabled={atLimit}
          onChange={handleSelectCourse}
          className="flex-[1.2_1_250px] min-w-[210px]"
          ariaLabel="Select a class"
        />

        <AnalyticsCombobox
          value={filterMode}
          options={MODE_OPTIONS}
          placeholder="By Instructor"
          searchable={false}
          disabled={atLimit || !selectedCourse}
          onChange={handleSelectMode}
          className="flex-[1.15_1_220px] min-w-[180px]"
          ariaLabel="Filter mode"
        />

        {filterMode === "instructor" ? (
          <>
            {instructorDropdown}
            {semesterDropdown}
          </>
        ) : (
          <>
            {semesterDropdown}
            {instructorDropdown}
          </>
        )}

        <button
          type="button"
          disabled={!canAddCourse}
          onClick={handleAddCourse}
          className={`inline-flex h-[44px] shrink-0 items-center justify-center rounded-[4px] bg-[var(--blue-500)] px-4 text-[14px] font-medium text-white transition-[background-color,opacity] duration-100 ${
            canAddCourse
              ? "cursor-pointer hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)]"
              : "cursor-not-allowed opacity-50"
          }`}
        >
          Add course
        </button>
      </div>

      {/* Course Cards Row (height 85px spacer when empty, 105px cards when populated) */}
      <div className="mt-4">
        {seriesList.length === 0 ? (
          <div className="h-[85px]" aria-hidden="true" />
        ) : (
          <div className="flex flex-wrap gap-3">
            {seriesList.map((item) => {
              const isSelected = selectedCardId === item.id;
              const badgeGpa = item.sectionAverage ?? item.courseAverage;
              const badgeLetter = getLetterGrade(badgeGpa);
              const tooltipDesc = formatAverageGradeTooltip(badgeGpa);
              const metaText = `${item.semester ?? "All semesters"} • ${item.instructor ?? "All instructors"}`;

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setSelectedCardId((curr) =>
                      curr === item.id ? null : item.id
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedCardId((curr) =>
                        curr === item.id ? null : item.id
                      );
                    }
                  }}
                  className={`bt-anim-jump-in flex h-[105px] min-w-[300px] max-w-[330px] max-[640px]:min-w-0 max-[640px]:max-w-full flex-[1_1_300px] flex-col justify-between rounded-[8px] border bg-[var(--foreground-color)] p-4 text-left transition-[border-color,filter,opacity,background-color] duration-150 cursor-pointer ${
                    isSelected
                      ? "border-[var(--blue-500)]"
                      : "border-[var(--border-color)] hover:border-[var(--label-color)]"
                  } ${item.hidden ? "grayscale opacity-65" : ""}`}
                >
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-4 w-4 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="bt-course-heading truncate text-[16px] font-medium leading-[1.2] text-[var(--heading-color)]">
                        {item.course.code}
                      </span>
                    </div>

                    <div
                      className="flex shrink-0 items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {badgeLetter && tooltipDesc && (
                        <HoverTooltip
                          title="Average Grade"
                          content={tooltipDesc}
                        >
                          <span
                            className={`text-[14px] font-semibold ${getGradeColorClass(badgeLetter)}`}
                          >
                            {badgeLetter}
                          </span>
                        </HoverTooltip>
                      )}

                      <button
                        type="button"
                        aria-label={
                          item.hidden ? "Show course on chart" : "Hide course on chart"
                        }
                        onClick={() => handleToggleVisibility(item.id)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--paragraph-color)] transition-colors duration-100 hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                      >
                        <BtEyeIcon off={item.hidden} size={16} />
                      </button>

                      <button
                        type="button"
                        aria-label={`Remove ${item.course.code}`}
                        onClick={() => handleRemoveCourse(item.id)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--paragraph-color)] transition-colors duration-100 hover:bg-[var(--button-hover-color)] hover:text-[var(--red-500)] cursor-pointer"
                      >
                        <TrashIcon size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="mt-2 flex flex-col gap-0.5 text-[14px] leading-[1.35]">
                    <div className="truncate text-[var(--description-color)]">
                      {item.course.title}
                    </div>
                    <div className="truncate text-[var(--paragraph-color)]">
                      {metaText}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2-Column Content Area (Chart + DataBoard) & Bottom Attribution */}
      <div className="flex flex-col gap-12 pt-12 max-[1000px]:gap-4 max-[1000px]:pt-4">
        <div className="flex items-start gap-12 max-[1000px]:flex-col max-[1000px]:gap-4">
          <GradesDistributionChart
            series={seriesList}
            selectedId={selectedCardId}
            hoveredGrade={hoveredGrade}
            onHoverGrade={setHoveredGrade}
          />

          <GradesDataBoard
            selectedSeries={selectedSeries}
            hoveredGrade={hoveredGrade}
          />
        </div>

        {/* Bottom Attribution Block (no global footer on /grades) */}
        <div className="flex w-full flex-col gap-1 pl-16 pb-6 max-[640px]:pl-0">
          <div className="text-[14px] font-medium text-[var(--heading-color)]">
            % of Students vs Grade Received
          </div>
          <p className="m-0 text-[13px] text-[var(--paragraph-color)]">
            We source our course grade data from Berkeley&apos;s official{" "}
            <a
              href="https://calanswers.berkeley.edu/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--blue-500)] no-underline hover:underline"
            >
              CalAnswers
            </a>{" "}
            database.
          </p>
        </div>
      </div>
    </main>
  );
}
