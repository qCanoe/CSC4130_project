"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import type {
  CatalogFilterState,
  DepartmentOption,
  SortByOption,
} from "@/lib/berkeleytime/types";
import { TIME_OPTIONS } from "@/lib/berkeleytime/format-utils";
import {
  CheckIcon,
  ChevronDownIcon,
  FilterIcon,
  SearchIcon,
  SortOrderIcon,
} from "./icons";

interface FilterSidebarProps {
  filters: CatalogFilterState;
  departments: DepartmentOption[];
  semesters: string[];
  requirementsList: string[];
  levelsList: string[];
  onChange: (patch: Partial<CatalogFilterState>) => void;
  onClear: () => void;
  compactMode?: boolean;
  onSaveCompactFilters?: () => void;
}

const SORT_OPTIONS: ReadonlyArray<{ value: SortByOption; label: string }> = [
  { value: "relevance", label: "Sort by Relevance" },
  { value: "units", label: "Sort by Units" },
  { value: "average_grade", label: "Sort by Average Grade" },
  { value: "open_seats", label: "Sort by Open Seats" },
];

const DAYS = [
  { idx: 0, label: "M" },
  { idx: 1, label: "Tu" },
  { idx: 2, label: "W" },
  { idx: 3, label: "Th" },
  { idx: 4, label: "F" },
  { idx: 5, label: "Sa" },
  { idx: 6, label: "Su" },
] as const;

type OpenDropdown =
  | null
  | "sort"
  | "semester"
  | "department"
  | "requirements"
  | "level"
  | "startTime"
  | "endTime";

export const FilterSidebar = memo(function FilterSidebar({
  filters,
  departments,
  semesters,
  requirementsList,
  levelsList,
  onChange,
  onClear,
  compactMode = false,
  onSaveCompactFilters,
}: FilterSidebarProps) {
  const [openMenu, setOpenMenu] = useState<OpenDropdown>(null);
  const [deptQuery, setDeptQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    if (openMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenu]);

  const filteredDepartments = useMemo(() => {
    const q = deptQuery.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)
    );
  }, [departments, deptQuery]);

  const selectedDeptObj = useMemo(
    () => departments.find((d) => d.code === filters.department) ?? null,
    [departments, filters.department]
  );

  const selectedSortLabel =
    SORT_OPTIONS.find((s) => s.value === filters.sortBy)?.label ?? "Sort by Relevance";

  const selectedStartLabel =
    TIME_OPTIONS.find((t) => t.value === filters.startTime)?.label ?? null;
  const selectedEndLabel =
    TIME_OPTIONS.find((t) => t.value === filters.endTime)?.label ?? null;

  function toggleRequirement(req: string) {
    const exists = filters.requirements.includes(req);
    onChange({
      requirements: exists
        ? filters.requirements.filter((r) => r !== req)
        : [...filters.requirements, req],
    });
  }

  function toggleLevel(lvl: string) {
    const exists = filters.levels.includes(lvl);
    onChange({
      levels: exists
        ? filters.levels.filter((l) => l !== lvl)
        : [...filters.levels, lvl],
    });
  }

  function toggleDay(dayIdx: number) {
    const exists = filters.days.includes(dayIdx);
    onChange({
      days: exists
        ? filters.days.filter((d) => d !== dayIdx)
        : [...filters.days, dayIdx].sort((a, b) => a - b),
    });
  }

  const minPercent = (filters.unitsMin / 5) * 100;
  const maxPercent = (filters.unitsMax / 5) * 100;

  return (
    <aside
      ref={containerRef}
      aria-label="Course filters"
      className={`bt-no-scrollbar h-full shrink-0 overflow-y-auto bg-[var(--foreground-color)] ${
        compactMode
          ? "w-full"
          : "w-[340px] border-r border-[var(--border-color)]"
      }`}
    >
      <div
        className={`flex flex-col gap-4 px-4 pb-10 ${
          compactMode ? "pt-3" : "pt-5"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-[16px] font-semibold leading-5 text-[var(--heading-color)]">
            Filters
          </h2>
          <button
            type="button"
            onClick={onClear}
            className="text-[13px] font-medium text-[var(--blue-500)] hover:text-[var(--blue-hover)] cursor-pointer"
          >
            Clear
          </button>
        </div>

        {/* Compact Save Filters button (matching mobile screenshot) */}
        {compactMode && onSaveCompactFilters && (
          <button
            type="button"
            onClick={onSaveCompactFilters}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-[14px] font-medium text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <FilterIcon size={15} />
            <span>Save Filters</span>
          </button>
        )}

        {/* Sort Controls */}
        <div className="flex items-stretch gap-2">
          <div className="relative flex-1 min-w-0">
            <button
              type="button"
              aria-expanded={openMenu === "sort"}
              onClick={() => setOpenMenu((m) => (m === "sort" ? null : "sort"))}
              className={`flex h-[42px] w-full items-center justify-between rounded-[4px] border bg-[var(--foreground-color)] px-4 text-[14px] text-[var(--heading-color)] cursor-pointer ${
                openMenu === "sort"
                  ? "border-2 border-[var(--blue-500)] px-[15px]"
                  : "border-[var(--border-color)]"
              }`}
            >
              <span className="truncate">{selectedSortLabel}</span>
              <span className="ml-3 flex h-6 items-center border-l border-[var(--border-color)] pl-3 text-[var(--label-color)]">
                <ChevronDownIcon
                  size={14}
                  className={`transition-transform duration-150 ${openMenu === "sort" ? "rotate-180" : ""}`}
                />
              </span>
            </button>
            {openMenu === "sort" && (
              <div
                className="bt-anim-dropdown-down absolute left-0 right-0 top-[calc(100%+4px)] z-[1100] flex flex-col gap-1 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1"
                style={{ boxShadow: "var(--menu-shadow)" }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange({ sortBy: opt.value });
                      setOpenMenu(null);
                    }}
                    className={`w-full rounded-[4px] px-3 py-2 text-left text-[14px] cursor-pointer ${
                      filters.sortBy === opt.value
                        ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                        : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label={
              filters.sortOrder === "desc"
                ? "Switch to ascending order"
                : "Switch to descending order"
            }
            title={
              filters.sortOrder === "desc"
                ? "Descending (click for ascending)"
                : "Ascending (click for descending)"
            }
            onClick={() =>
              onChange({
                sortOrder: filters.sortOrder === "desc" ? "asc" : "desc",
              })
            }
            className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
          >
            <SortOrderIcon ascending={filters.sortOrder === "asc"} size={16} />
          </button>
        </div>

        {/* Semester */}
        <div className="flex flex-col">
          <label className="mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
            Semester
          </label>
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === "semester"}
              onClick={() => setOpenMenu((m) => (m === "semester" ? null : "semester"))}
              className={`flex h-[42px] w-full items-center justify-between rounded-[4px] border bg-[var(--foreground-color)] px-4 text-[14px] text-[var(--heading-color)] cursor-pointer ${
                openMenu === "semester"
                  ? "border-2 border-[var(--blue-500)] px-[15px]"
                  : "border-[var(--border-color)]"
              }`}
            >
              <span className="truncate">{filters.semester}</span>
              <span className="ml-3 flex h-6 items-center border-l border-[var(--border-color)] pl-3 text-[var(--label-color)]">
                <ChevronDownIcon
                  size={14}
                  className={`transition-transform duration-150 ${openMenu === "semester" ? "rotate-180" : ""}`}
                />
              </span>
            </button>
            {openMenu === "semester" && (
              <div
                className="bt-anim-dropdown-down bt-thin-scrollbar absolute left-0 right-0 top-[calc(100%+4px)] z-[1100] max-h-[220px] overflow-y-auto rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-1"
                style={{ boxShadow: "var(--menu-shadow)" }}
              >
                {semesters.map((sem) => (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => {
                      onChange({ semester: sem });
                      setOpenMenu(null);
                    }}
                    className={`w-full rounded-[4px] px-3 py-2 text-left text-[14px] cursor-pointer ${
                      filters.semester === sem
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

        {/* Department (searchable combobox) */}
        <div className="flex flex-col">
          <label className="mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
            Department
          </label>
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === "department"}
              onClick={() => {
                setDeptQuery("");
                setOpenMenu((m) => (m === "department" ? null : "department"));
              }}
              className={`flex h-[42px] w-full items-center justify-between rounded-[4px] border bg-[var(--foreground-color)] px-4 text-[14px] cursor-pointer ${
                selectedDeptObj
                  ? "text-[var(--heading-color)]"
                  : "text-[var(--label-color)]"
              } ${
                openMenu === "department"
                  ? "border-2 border-[var(--blue-500)] px-[15px]"
                  : "border-[var(--border-color)]"
              }`}
            >
              <span className="truncate">
                {selectedDeptObj ? selectedDeptObj.name : "Select a department"}
              </span>
              <span className="ml-3 flex h-6 items-center border-l border-[var(--border-color)] pl-3 text-[var(--label-color)]">
                <ChevronDownIcon
                  size={14}
                  className={`transition-transform duration-150 ${openMenu === "department" ? "rotate-180" : ""}`}
                />
              </span>
            </button>
            {openMenu === "department" && (
              <div
                className="bt-anim-dropdown-down absolute left-0 right-0 top-[calc(100%+4px)] z-[1100] flex max-h-[280px] flex-col overflow-hidden rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
                style={{ boxShadow: "var(--menu-shadow)" }}
              >
                <div className="flex items-center gap-2 border-b border-[var(--border-color)] px-3 py-2">
                  <SearchIcon size={14} className="shrink-0 text-[var(--label-color)]" />
                  <input
                    type="text"
                    autoFocus
                    value={deptQuery}
                    onChange={(e) => setDeptQuery(e.target.value)}
                    placeholder="Search departments..."
                    className="w-full border-none bg-transparent text-[14px] text-[var(--heading-color)] outline-none placeholder:text-[var(--label-color)]"
                  />
                </div>
                <div className="bt-thin-scrollbar flex flex-col gap-1 overflow-y-auto p-1">
                  {filters.department && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange({ department: null });
                        setOpenMenu(null);
                      }}
                      className="w-full rounded-[4px] px-3 py-2 text-left text-[13px] font-medium text-[var(--blue-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                    >
                      All Departments
                    </button>
                  )}
                  {filteredDepartments.length === 0 ? (
                    <div className="px-3 py-5 text-center text-[13px] text-[var(--label-color)]">
                      No departments found
                    </div>
                  ) : (
                    filteredDepartments.map((dept, idx) => (
                      <button
                        key={`${dept.code}-${dept.name}-${idx}`}
                        type="button"
                        onClick={() => {
                          onChange({
                            department:
                              filters.department === dept.code ? null : dept.code,
                          });
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-[4px] px-3 py-2 text-left text-[14px] cursor-pointer ${
                          filters.department === dept.code
                            ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                            : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                        }`}
                      >
                        <span className="truncate">{dept.name}</span>
                        <span className="shrink-0 text-[12px] text-[var(--label-color)]">
                          {dept.code}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Requirements (multi-select) */}
        <div className="flex flex-col">
          <label className="mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
            Requirements
          </label>
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === "requirements"}
              onClick={() =>
                setOpenMenu((m) => (m === "requirements" ? null : "requirements"))
              }
              className={`flex min-h-[42px] w-full items-center justify-between rounded-[4px] border bg-[var(--foreground-color)] px-4 py-2 text-[14px] cursor-pointer ${
                filters.requirements.length > 0
                  ? "text-[var(--heading-color)]"
                  : "text-[var(--label-color)]"
              } ${
                openMenu === "requirements"
                  ? "border-2 border-[var(--blue-500)] px-[15px]"
                  : "border-[var(--border-color)]"
              }`}
            >
              <span className="truncate text-left">
                {filters.requirements.length === 0
                  ? "Filter by requirements"
                  : filters.requirements.length === 1
                    ? filters.requirements[0]
                    : `${filters.requirements.length} requirements selected`}
              </span>
              <span className="ml-3 flex h-6 shrink-0 items-center border-l border-[var(--border-color)] pl-3 text-[var(--label-color)]">
                <ChevronDownIcon
                  size={14}
                  className={`transition-transform duration-150 ${openMenu === "requirements" ? "rotate-180" : ""}`}
                />
              </span>
            </button>
            {openMenu === "requirements" && (
              <div
                className="bt-anim-dropdown-down bt-thin-scrollbar absolute left-0 right-0 top-[calc(100%+4px)] z-[1100] max-h-[240px] overflow-y-auto rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                style={{ boxShadow: "var(--menu-shadow)" }}
              >
                {requirementsList.map((req) => {
                  const checked = filters.requirements.includes(req);
                  return (
                    <button
                      key={req}
                      type="button"
                      onClick={() => toggleRequirement(req)}
                      className="flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-[14px] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                    >
                      <span
                        className={`grid h-4 w-4 shrink-0 place-items-center rounded-[4px] ${
                          checked
                            ? "bg-[var(--blue-500)] text-white"
                            : "border-2 border-[var(--paragraph-color)]"
                        }`}
                      >
                        {checked && <CheckIcon size={11} />}
                      </span>
                      <span className="truncate">{req}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Class Level (multi-select) */}
        <div className="flex flex-col">
          <label className="mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
            Class Level
          </label>
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === "level"}
              onClick={() => setOpenMenu((m) => (m === "level" ? null : "level"))}
              className={`flex min-h-[42px] w-full items-center justify-between rounded-[4px] border bg-[var(--foreground-color)] px-4 py-2 text-[14px] cursor-pointer ${
                filters.levels.length > 0
                  ? "text-[var(--heading-color)]"
                  : "text-[var(--label-color)]"
              } ${
                openMenu === "level"
                  ? "border-2 border-[var(--blue-500)] px-[15px]"
                  : "border-[var(--border-color)]"
              }`}
            >
              <span className="truncate text-left">
                {filters.levels.length === 0
                  ? "Select class levels"
                  : filters.levels.join(", ")}
              </span>
              <span className="ml-3 flex h-6 shrink-0 items-center border-l border-[var(--border-color)] pl-3 text-[var(--label-color)]">
                <ChevronDownIcon
                  size={14}
                  className={`transition-transform duration-150 ${openMenu === "level" ? "rotate-180" : ""}`}
                />
              </span>
            </button>
            {openMenu === "level" && (
              <div
                className="bt-anim-dropdown-down absolute left-0 right-0 top-[calc(100%+4px)] z-[1100] rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                style={{ boxShadow: "var(--menu-shadow)" }}
              >
                {levelsList.map((lvl) => {
                  const checked = filters.levels.includes(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => toggleLevel(lvl)}
                      className="flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-[14px] text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                    >
                      <span
                        className={`grid h-4 w-4 shrink-0 place-items-center rounded-[4px] ${
                          checked
                            ? "bg-[var(--blue-500)] text-white"
                            : "border-2 border-[var(--paragraph-color)]"
                        }`}
                      >
                        {checked && <CheckIcon size={11} />}
                      </span>
                      <span>{lvl}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Units Dual-Thumb Slider */}
        <div className="flex flex-col">
          <label className="mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
            Units
          </label>
          <div className="px-2 pt-1.5 pb-0.5">
            <div className="relative h-5 flex items-center">
              {/* Background track */}
              <div className="h-[5px] w-full rounded-full bg-[var(--border-color)]" />
              {/* Active range track */}
              <div
                className="absolute h-[5px] rounded-full bg-[var(--blue-500)]"
                style={{
                  left: `${minPercent}%`,
                  width: `${Math.max(0, maxPercent - minPercent)}%`,
                }}
              />
              {/* Min visual thumb */}
              <div
                className="pointer-events-none absolute top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[var(--blue-500)] bg-white shadow-xs"
                style={{ left: `${minPercent}%` }}
              />
              {/* Max visual thumb */}
              <div
                className="pointer-events-none absolute top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[var(--blue-500)] bg-white shadow-xs"
                style={{ left: `${maxPercent}%` }}
              />
              {/* Native accessible range inputs */}
              <input
                type="range"
                aria-label="Minimum units"
                min={0}
                max={5}
                step={1}
                value={filters.unitsMin}
                onChange={(e) => {
                  const val = Math.min(Number(e.target.value), filters.unitsMax);
                  onChange({ unitsMin: val });
                }}
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent"
                style={{ zIndex: filters.unitsMin >= 4 ? 4 : 2 }}
              />
              <input
                type="range"
                aria-label="Maximum units"
                min={0}
                max={5}
                step={1}
                value={filters.unitsMax}
                onChange={(e) => {
                  const val = Math.max(Number(e.target.value), filters.unitsMin);
                  onChange({ unitsMax: val });
                }}
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent"
                style={{ zIndex: 3 }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[13px] text-[var(--paragraph-color)] select-none">
              <span>0</span>
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4</span>
              <span>5+</span>
            </div>
          </div>
        </div>

        {/* Day and Time */}
        <div className="flex flex-col">
          <label className="mb-1.5 text-[14px] font-medium leading-5 text-[var(--heading-color)]">
            Day and Time
          </label>
          <div className="flex w-full gap-[6px]">
            {DAYS.map((d) => {
              const active = filters.days.includes(d.idx);
              return (
                <button
                  key={d.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDay(d.idx)}
                  className={`flex h-[35px] flex-1 items-center justify-center rounded-[8px] border text-[13px] font-medium select-none cursor-pointer ${
                    active
                      ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                      : "border-[var(--border-color)] bg-[var(--button-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          {/* Start to End Time Pickers */}
          <div className="mt-2 flex items-stretch gap-2">
            {/* Start Time */}
            <div className="relative flex-1 min-w-0">
              <button
                type="button"
                aria-expanded={openMenu === "startTime"}
                onClick={() =>
                  setOpenMenu((m) => (m === "startTime" ? null : "startTime"))
                }
                className={`flex h-[42px] w-full items-center justify-between rounded-[4px] border bg-[var(--foreground-color)] px-3 text-[14px] cursor-pointer ${
                  selectedStartLabel
                    ? "text-[var(--heading-color)]"
                    : "text-[var(--label-color)]"
                } ${
                  openMenu === "startTime"
                    ? "border-2 border-[var(--blue-500)] px-[11px]"
                    : "border-[var(--border-color)]"
                }`}
              >
                <span className="truncate">{selectedStartLabel ?? "Start"}</span>
                <span className="ml-2 flex h-5 items-center border-l border-[var(--border-color)] pl-2 text-[var(--label-color)]">
                  <ChevronDownIcon size={13} />
                </span>
              </button>
              {openMenu === "startTime" && (
                <div
                  className="bt-anim-dropdown-up bt-thin-scrollbar absolute left-0 right-0 bottom-[calc(100%+4px)] z-[1100] max-h-[200px] overflow-y-auto rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                  style={{ boxShadow: "var(--menu-shadow)" }}
                >
                  {filters.startTime && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange({ startTime: null });
                        setOpenMenu(null);
                      }}
                      className="w-full rounded-[4px] px-2.5 py-1.5 text-left text-[13px] font-medium text-[var(--blue-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                    >
                      Any start time
                    </button>
                  )}
                  {TIME_OPTIONS.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => {
                        onChange({ startTime: t.value });
                        setOpenMenu(null);
                      }}
                      className={`w-full rounded-[4px] px-2.5 py-1.5 text-left text-[13px] cursor-pointer ${
                        filters.startTime === t.value
                          ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                          : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="flex shrink-0 items-center text-[14px] font-medium text-[var(--paragraph-color)]">
              to
            </span>

            {/* End Time */}
            <div className="relative flex-1 min-w-0">
              <button
                type="button"
                aria-expanded={openMenu === "endTime"}
                onClick={() =>
                  setOpenMenu((m) => (m === "endTime" ? null : "endTime"))
                }
                className={`flex h-[42px] w-full items-center justify-between rounded-[4px] border bg-[var(--foreground-color)] px-3 text-[14px] cursor-pointer ${
                  selectedEndLabel
                    ? "text-[var(--heading-color)]"
                    : "text-[var(--label-color)]"
                } ${
                  openMenu === "endTime"
                    ? "border-2 border-[var(--blue-500)] px-[11px]"
                    : "border-[var(--border-color)]"
                }`}
              >
                <span className="truncate">{selectedEndLabel ?? "End"}</span>
                <span className="ml-2 flex h-5 items-center border-l border-[var(--border-color)] pl-2 text-[var(--label-color)]">
                  <ChevronDownIcon size={13} />
                </span>
              </button>
              {openMenu === "endTime" && (
                <div
                  className="bt-anim-dropdown-up bt-thin-scrollbar absolute left-0 right-0 bottom-[calc(100%+4px)] z-[1100] max-h-[200px] overflow-y-auto rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-1 flex flex-col gap-0.5"
                  style={{ boxShadow: "var(--menu-shadow)" }}
                >
                  {filters.endTime && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange({ endTime: null });
                        setOpenMenu(null);
                      }}
                      className="w-full rounded-[4px] px-2.5 py-1.5 text-left text-[13px] font-medium text-[var(--blue-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                    >
                      Any end time
                    </button>
                  )}
                  {TIME_OPTIONS.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => {
                        onChange({ endTime: t.value });
                        setOpenMenu(null);
                      }}
                      className={`w-full rounded-[4px] px-2.5 py-1.5 text-left text-[13px] cursor-pointer ${
                        filters.endTime === t.value
                          ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                          : "text-[var(--secondary-color)] hover:bg-[var(--button-hover-color)]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
});
