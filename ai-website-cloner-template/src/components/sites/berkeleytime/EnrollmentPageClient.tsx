"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ANALYTICS_COURSES,
  MAX_COMPARE_SERIES,
  buildCatalogUrlForAnalyticsCourse,
  decodeEnrollmentInputParam,
  encodeEnrollmentInputParam,
  findAnalyticsCourse,
  formatAverageGradeTooltip,
  getCourseSemesters,
  getEnrollmentHistoryForTerm,
  isAnalyticsHistoriesLoaded,
  loadAnalyticsHistories,
  pickNextSeriesColor,
  type AnalyticsCourse,
  type ComputedEnrollmentSeries,
} from "@/lib/berkeleytime/analytics-utils";
import {
  buildGradesUrlForCourse,
  formatUnits,
  getEnrollmentColorClass,
  getGradeColorClass,
  getLetterGrade,
} from "@/lib/berkeleytime/format-utils";
import { AnalyticsCombobox, type ComboboxOption } from "./AnalyticsCombobox";
import { HoverTooltip } from "./HoverTooltip";

const EnrollmentMultiChart = dynamic(
  () => import("./EnrollmentMultiChart").then((m) => m.EnrollmentMultiChart),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-1 min-h-[360px] items-center justify-center text-[13px] text-[var(--paragraph-color)]">
        Loading enrollment chart...
      </div>
    ),
  }
);
import {
  ChevronRightIcon,
  EditPencilIcon,
  StarIcon,
  TrashIcon,
} from "./icons";

function makeEnrollSeriesId(
  courseCode: string,
  semester: string,
  year: number,
  sectionNumber: string
): string {
  return `${courseCode}::${semester}-${year}::${sectionNumber}`;
}

function buildEnrollmentSeries(
  course: AnalyticsCourse,
  semester: "Spring" | "Fall" | "Summer",
  year: number,
  sessionId: string,
  sectionNumber: string,
  color: string
): ComputedEnrollmentSeries {
  const data = getEnrollmentHistoryForTerm(course, semester, year);
  return {
    id: makeEnrollSeriesId(course.code, semester, year, sectionNumber),
    course,
    semester,
    year,
    sessionId,
    sectionNumber,
    color,
    enrolledCount: data.enrolledCount,
    maxEnroll: data.maxEnroll,
    waitlistedCount: data.waitlistedCount,
    history: data.history,
    updatedLabel: "Updated 10 minutes ago.",
  };
}

function formatSectionDisplay(sectionNumber: string): string {
  const cleaned = sectionNumber.replace(/^0+/, "");
  return `Section ${cleaned || sectionNumber}`;
}

interface PillSwitchProps {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (next: boolean) => void;
}

function PillSwitch({
  checked,
  disabled = false,
  label,
  onChange,
}: PillSwitchProps) {
  return (
    <label
      className={`inline-flex items-center gap-2 text-[14px] select-none ${
        disabled
          ? "cursor-not-allowed opacity-65 text-[var(--paragraph-color)]"
          : "cursor-pointer text-[var(--paragraph-color)] hover:text-[var(--heading-color)]"
      }`}
    >
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => {
          if (!disabled) onChange(!checked);
        }}
        className={`relative inline-flex h-[16px] w-[27px] shrink-0 items-center rounded-full transition-colors duration-100 ${
          checked
            ? "bg-[var(--blue-500)]"
            : "bg-[var(--border-color)]"
        } ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span
          className="block h-[12px] w-[12px] rounded-full bg-white shadow-xs transition-transform duration-100"
          style={{
            transform: checked ? "translateX(13px)" : "translateX(2px)",
          }}
        />
      </button>
    </label>
  );
}

export function EnrollmentPageClient() {
  const searchParams = useSearchParams();

  // Sidebar state
  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<string | null>(null);
  const [semesterDropdownOpen, setSemesterDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Active series & chart controls
  const [seriesList, setSeriesList] = useState<ComputedEnrollmentSeries[]>([]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [showPhases, setShowPhases] = useState(true);
  const [showAsCount, setShowAsCount] = useState(false);
  const hydratedRef = useRef(false);

  // Hydrate from ?input=... URL params
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const inputs = searchParams.getAll("input");
    if (inputs.length === 0) return;

    const loaded: ComputedEnrollmentSeries[] = [];
    for (const raw of inputs) {
      if (loaded.length >= MAX_COMPARE_SERIES) break;
      const decoded = decodeEnrollmentInputParam(raw);
      if (!decoded) continue;
      const id = makeEnrollSeriesId(
        decoded.course.code,
        decoded.semester,
        decoded.year,
        decoded.sectionNumber
      );
      if (loaded.some((s) => s.id === id)) continue;
      const color = pickNextSeriesColor(loaded.map((s) => s.color));
      loaded.push(
        buildEnrollmentSeries(
          decoded.course,
          decoded.semester,
          decoded.year,
          decoded.sessionId,
          decoded.sectionNumber,
          color
        )
      );
    }

    if (loaded.length > 0) {
      const timer = window.setTimeout(() => {
        setSeriesList(loaded);
      }, 0);
      if (!isAnalyticsHistoriesLoaded()) {
        loadAnalyticsHistories().then(() => {
          setSeriesList((prev) =>
            prev.map((item) =>
              buildEnrollmentSeries(
                item.course,
                item.semester,
                item.year,
                item.sessionId,
                item.sectionNumber,
                item.color
              )
            )
          );
        });
      }
      return () => window.clearTimeout(timer);
    } else if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/enrollment");
    }
  }, [searchParams]);

  const syncUrlParams = (nextList: ComputedEnrollmentSeries[]) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    for (const s of nextList) {
      params.append("input", encodeEnrollmentInputParam(s));
    }
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/enrollment?${qs}` : "/enrollment");
  };

  const selectedCourse = useMemo(
    () => (selectedCourseCode ? findAnalyticsCourse(selectedCourseCode) : null),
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

  const semesterOptions: ComboboxOption[] = useMemo(() => {
    if (!selectedCourse) return [];
    return getCourseSemesters(selectedCourse).map((sem) => ({
      value: sem,
      label: sem,
    }));
  }, [selectedCourse]);

  const candidateAlreadyAdded = useMemo(() => {
    if (!selectedCourse || !selectedSemester) return false;
    const [sem, yrStr] = selectedSemester.split(" ");
    const yr = parseInt(yrStr, 10);
    return seriesList.some(
      (s) =>
        s.course.code === selectedCourse.code &&
        s.semester === sem &&
        s.year === yr
    );
  }, [selectedCourse, selectedSemester, seriesList]);

  const atLimit = seriesList.length >= MAX_COMPARE_SERIES;
  const canAddCourse =
    Boolean(selectedCourse && selectedSemester) &&
    !candidateAlreadyAdded &&
    !atLimit;

  const sameSemester = useMemo(() => {
    if (seriesList.length <= 1) return true;
    const firstTerm = `${seriesList[0].semester} ${seriesList[0].year}`;
    return seriesList.every((s) => `${s.semester} ${s.year}` === firstTerm);
  }, [seriesList]);

  const handleSelectCourse = (code: string | null) => {
    setSelectedCourseCode(code);
    setSelectedSemester(null);
    if (code) {
      void loadAnalyticsHistories();
      window.setTimeout(() => setSemesterDropdownOpen(true), 20);
    } else {
      setSemesterDropdownOpen(false);
    }
  };

  const handleAddCourse = () => {
    if (!canAddCourse || !selectedCourse || !selectedSemester) return;
    const [semRaw, yrStr] = selectedSemester.split(" ");
    const semester = (
      semRaw === "Fall" || semRaw === "Spring" || semRaw === "Summer"
        ? semRaw
        : "Spring"
    ) as "Spring" | "Fall" | "Summer";
    const year = parseInt(yrStr, 10);
    const matchingOff = selectedCourse.offerings.find(
      (o) => o.semester === semester && o.year === year
    );
    const color = pickNextSeriesColor(seriesList.map((s) => s.color));
    const entry = buildEnrollmentSeries(
      selectedCourse,
      semester,
      year,
      matchingOff?.sessionId ?? "1",
      matchingOff?.sectionNumber ?? "001",
      color
    );

    const nextList = [entry, ...seriesList];
    setSeriesList(nextList);
    syncUrlParams(nextList);

    if (!isAnalyticsHistoriesLoaded()) {
      loadAnalyticsHistories().then(() => {
        setSeriesList((prev) =>
          prev.map((item) =>
            buildEnrollmentSeries(
              item.course,
              item.semester,
              item.year,
              item.sessionId,
              item.sectionNumber,
              item.color
            )
          )
        );
      });
    }
  };

  const handleEditCourse = (item: ComputedEnrollmentSeries) => {
    const nextList = seriesList.filter((s) => s.id !== item.id);
    setSeriesList(nextList);
    syncUrlParams(nextList);
    if (focusedId === item.id) setFocusedId(null);

    setSelectedCourseCode(item.course.code);
    setSelectedSemester(`${item.semester} ${item.year}`);
    setSemesterDropdownOpen(false);
    setDrawerOpen(true);
  };

  const handleDeleteCourse = (id: string) => {
    const nextList = seriesList.filter((s) => s.id !== id);
    setSeriesList(nextList);
    syncUrlParams(nextList);
    if (focusedId === id) setFocusedId(null);
  };

  const sidebarContent = (
    <div className="flex h-full w-[248px] flex-col border-r border-[var(--border-color)] bg-[var(--foreground-color)]">
      {/* Sidebar Header */}
      <div className="border-b border-[var(--border-color)] p-4">
        <h1 className="m-0 text-[18px] font-medium leading-[20px] text-[var(--heading-color)]">
          Enrollment
        </h1>
      </div>

      {/* Sidebar Body */}
      <div className="flex flex-col gap-[14px] p-4">
        <div className="flex flex-col">
          <label className="mb-2 text-[14px] font-medium leading-[20px] text-[var(--heading-color)]">
            Class
          </label>
          <AnalyticsCombobox
            value={selectedCourseCode}
            options={courseOptions}
            placeholder="Select a class"
            searchPlaceholder="Search classes"
            groupHeading="CATALOG"
            clearable
            onChange={handleSelectCourse}
            ariaLabel="Select a class"
          />
        </div>

        {selectedCourse && (
          <div className="bt-anim-ai-expand flex flex-col">
            <label className="mb-2 text-[14px] font-medium leading-[20px] text-[var(--heading-color)]">
              Semester
            </label>
            <AnalyticsCombobox
              value={selectedSemester}
              options={semesterOptions}
              placeholder="Select a semester"
              searchPlaceholder="Search semesters..."
              open={semesterDropdownOpen}
              onOpenChange={setSemesterDropdownOpen}
              onChange={(val) => setSelectedSemester(val)}
              ariaLabel="Select a semester"
            />
          </div>
        )}

        {selectedCourse && selectedSemester && (
          <button
            type="button"
            disabled={!canAddCourse}
            onClick={handleAddCourse}
            className={`bt-anim-fade inline-flex h-8 w-full items-center justify-center rounded-[4px] px-3 text-[13px] font-medium transition-[background-color,opacity] duration-100 ${
              candidateAlreadyAdded
                ? "cursor-not-allowed border border-[var(--border-color)] bg-[var(--button-hover-color)] text-[var(--heading-color)] opacity-50"
                : atLimit
                  ? "cursor-not-allowed bg-[var(--blue-500)] text-white opacity-50"
                  : "cursor-pointer bg-[var(--blue-500)] text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)]"
            }`}
          >
            {candidateAlreadyAdded
              ? "Already added"
              : atLimit
                ? "Max 4 courses"
                : "Add course"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {/* Persistent Desktop Left Sidebar (> 992px) */}
      <aside className="hidden min-[993px]:flex shrink-0">
        {sidebarContent}
      </aside>

      {/* Compact/Mobile Collapsed 30px Strip Trigger (<= 992px) */}
      <button
        type="button"
        aria-label="Open sidebar"
        onClick={() => setDrawerOpen(true)}
        className="flex min-[993px]:hidden w-[30px] shrink-0 items-center justify-center border-r border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
      >
        <ChevronRightIcon size={16} />
      </button>

      {/* Slide-over Sidebar Drawer (<= 992px) */}
      {drawerOpen && (
        <div className="min-[993px]:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="bt-anim-fade absolute inset-0 z-[20] bg-black/25"
          />
          <aside className="bt-anim-drawer-left absolute top-0 bottom-0 left-0 z-[30] flex shadow-lg">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Right Content Area (independently scrollable) */}
      <main className="bt-thin-scrollbar flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="flex w-full max-w-[1920px] flex-1 flex-col gap-4 px-5 pt-4 pb-5 max-[640px]:px-3">
          {/* Top Course Cards Grid or Compact Quiet Empty Strip */}
          {seriesList.length === 0 ? (
            <div className="flex items-center justify-between gap-3 rounded-[8px] border border-dashed border-[var(--border-color)] bg-[var(--backdrop-color)]/35 px-4 py-3 text-[13px] text-[var(--paragraph-color)]">
              <span>
                Compare up to 4 CUHK-SZ courses across SIS registration rounds (Phase 1, General Round, Add-Drop).
              </span>
              <span className="shrink-0 text-[12px] font-medium tabular-nums text-[var(--label-color)]">
                0 / {MAX_COMPARE_SERIES} selected
              </span>
            </div>
          ) : (
            <div className="grid shrink-0 gap-3 grid-cols-[repeat(auto-fit,minmax(350px,1fr))] max-[420px]:grid-cols-1">
              {seriesList.map((item) => {
                const isFocused = focusedId === item.id;
                const isDimmed = focusedId !== null && !isFocused;
                const avgLetter = getLetterGrade(item.course.allTimeAverage);
                const gradeTip = formatAverageGradeTooltip(
                  item.course.allTimeAverage
                );
                const enrollPct =
                  item.maxEnroll > 0
                    ? Math.round((item.enrolledCount / item.maxEnroll) * 100)
                    : 0;
                const enrollTip = `${item.enrolledCount.toLocaleString()}/${item.maxEnroll.toLocaleString()} students are enrolled in this class for this semester.\n${item.updatedLabel}`;

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      setFocusedId((curr) =>
                        curr === item.id ? null : item.id
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setFocusedId((curr) =>
                          curr === item.id ? null : item.id
                        );
                      }
                    }}
                    className={`bt-anim-jump-in flex flex-col justify-between rounded-[8px] border bg-[var(--foreground-color)] p-4 text-left transition-[opacity,filter,border-color] duration-150 cursor-pointer border-[var(--border-color)] hover:border-[var(--label-color)] ${
                      isDimmed ? "opacity-70" : "opacity-100"
                    }`}
                  >
                    {/* Top Header Row: Pill + Code | Edit + Delete */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-[14px] w-[8px] shrink-0 rounded-[2px] transition-[filter,opacity] duration-150"
                            style={{
                              backgroundColor: item.color,
                              filter: isDimmed ? "grayscale(85%) brightness(0.55)" : undefined,
                              opacity: isDimmed ? 0.5 : 1,
                            }}
                          />
                          <span className="bt-course-heading truncate text-[16px] font-[660] leading-[1.25] text-[var(--heading-color)]">
                            {item.course.code}
                          </span>
                        </div>

                        <Link
                          href={buildCatalogUrlForAnalyticsCourse(item.course)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1 block truncate text-[14px] leading-[1.4] text-[var(--description-color)] no-underline hover:text-[var(--heading-color)] hover:underline"
                        >
                          {item.course.title}
                        </Link>

                        <div className="text-[14px] leading-[1.5] text-[var(--paragraph-color)]">
                          {item.semester} {item.year} •{" "}
                          {formatSectionDisplay(item.sectionNumber)}
                        </div>
                      </div>

                      <div
                        className="flex shrink-0 items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`Edit ${item.course.code}`}
                          onClick={() => handleEditCourse(item)}
                          className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-[6px] border border-[var(--border-color)] bg-transparent text-[var(--paragraph-color)] transition-[background-color,color,border-color] duration-150 hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                        >
                          <EditPencilIcon size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${item.course.code}`}
                          onClick={() => handleDeleteCourse(item.id)}
                          className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-[6px] border border-[var(--border-color)] bg-transparent text-[var(--paragraph-color)] transition-[background-color,color,border-color] duration-150 hover:bg-[var(--button-hover-color)] hover:text-[var(--red-500)] cursor-pointer"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Bottom Info Row: Avg Grade | % enrolled | Units | Ratings */}
                    <div
                      className="mt-2.5 flex flex-wrap items-center gap-3 text-[14px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {avgLetter && gradeTip && (
                        <HoverTooltip title="Average Grade" content={gradeTip}>
                          <Link
                            href={buildGradesUrlForCourse(
                              item.course.subject,
                              item.course.courseNumber
                            )}
                            className={`font-semibold no-underline hover:underline ${getGradeColorClass(avgLetter)}`}
                          >
                            {avgLetter}
                          </Link>
                        </HoverTooltip>
                      )}

                      {item.maxEnroll > 0 && (
                        <HoverTooltip
                          title="Enrollment"
                          content={
                            <span className="whitespace-pre-line">{enrollTip}</span>
                          }
                        >
                          <span
                            className={`font-medium tabular-nums ${getEnrollmentColorClass(enrollPct)}`}
                          >
                            {enrollPct}% enrolled
                          </span>
                        </HoverTooltip>
                      )}

                      <span className="text-[var(--paragraph-color)]">
                        {formatUnits(item.course.unitsMin, item.course.unitsMax)}
                      </span>

                      {item.course.ratingsCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[var(--paragraph-color)] tabular-nums">
                          <StarIcon size={14} />
                          <span>{item.course.ratingsCount}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Graph Container (dashed when empty, solid border when courses loaded) */}
          <div
            className={`flex flex-1 flex-col p-4 ${
              seriesList.length === 0
                ? "min-h-[480px] rounded-[6px] border border-dashed border-[var(--border-color)]"
                : "rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
            }`}
          >
            {/* Top-Right Toggles Row */}
            <div className="mb-2 flex flex-wrap items-center justify-end gap-4">
              <PillSwitch
                label="Show phases"
                checked={showPhases}
                disabled={!sameSemester}
                onChange={setShowPhases}
              />
              <PillSwitch
                label="Show as student count"
                checked={showAsCount}
                onChange={setShowAsCount}
              />
            </div>

            {/* Empty Prompt or Interactive Multi-Series Chart */}
            {seriesList.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-center">
                <p className="m-0 text-[14px] text-[var(--paragraph-color)]">
                  Add a class from the sidebar to view enrollment trends.
                </p>
              </div>
            ) : (
              <EnrollmentMultiChart
                series={seriesList}
                focusedId={focusedId}
                showPhases={showPhases}
                sameSemester={sameSemester}
                showAsCount={showAsCount}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
