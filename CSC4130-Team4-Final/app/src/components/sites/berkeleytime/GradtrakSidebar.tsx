"use client";

import { useState } from "react";
import {
  BREADTH_REQUIREMENTS,
  classMatchesTag,
  getCollegeSectionTitle,
  getMajorRequirements,
  getPlanStats,
  type GradtrakClass,
  type GradtrakPlanState,
} from "@/lib/berkeleytime/gradtrak-store";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  InfoCircleIcon,
  SidebarToggleIcon,
} from "./icons";

interface GradtrakSidebarProps {
  plan: GradtrakPlanState;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onToggleManualRequirement: (reqId: string) => void;
}

interface RequirementStatusProps {
  reqId: string;
  autoFulfilled: boolean;
  manuallyFulfilled: boolean;
  onToggle: (id: string) => void;
}

function RequirementCheckButton({
  reqId,
  autoFulfilled,
  manuallyFulfilled,
  onToggle,
}: RequirementStatusProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggle(reqId);
  };

  if (autoFulfilled) {
    return (
      <button
        type="button"
        onClick={handleClick}
        title="Fulfilled — click to toggle manual override"
        aria-label="Requirement fulfilled"
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--emerald-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
      >
        <CheckIcon size={13} />
      </button>
    );
  }

  if (manuallyFulfilled) {
    return (
      <button
        type="button"
        onClick={handleClick}
        title="Manually marked — click to clear"
        aria-label="Requirement manually marked"
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer"
      >
        <CheckIcon size={13} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Not fulfilled — click to mark manually"
      aria-label="Mark requirement manually fulfilled"
      className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border border-dashed border-[var(--paragraph-color)]/45 hover:border-[var(--heading-color)] cursor-pointer"
    />
  );
}

interface RequirementLeafProps {
  reqId: string;
  label: string;
  current: number;
  target: number;
  unitKind: "courses" | "units";
  matchingClasses?: GradtrakClass[];
  manuallyFulfilled: boolean;
  onToggleManual: (id: string) => void;
  defaultExpanded?: boolean;
  indented?: boolean;
}

function RequirementLeaf({
  reqId,
  label,
  current,
  target,
  unitKind,
  matchingClasses = [],
  manuallyFulfilled,
  onToggleManual,
  defaultExpanded = true,
  indented = false,
}: RequirementLeafProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const autoFulfilled = current >= target;

  return (
    <div className={indented ? "pl-6" : ""}>
      <div className="flex items-start gap-2 py-1.5">
        <RequirementCheckButton
          reqId={reqId}
          autoFulfilled={autoFulfilled}
          manuallyFulfilled={manuallyFulfilled}
          onToggle={onToggleManual}
        />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-left text-[13px] font-medium text-[var(--heading-color)] hover:opacity-80 cursor-pointer"
          >
            <span className="leading-[1.35]">{label}</span>
            <span className="shrink-0 text-[var(--paragraph-color)]">
              {expanded ? <ChevronDownIcon size={13} /> : <ChevronRightIcon size={13} />}
            </span>
          </button>
          {expanded && (
            <div className="mt-1 space-y-1">
              <div className="text-[12px] text-[var(--paragraph-color)] tabular-nums">
                {current} / {target} {unitKind} currently satisfying
              </div>
              {matchingClasses.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {matchingClasses.map((cls) => (
                    <span
                      key={cls.id}
                      className="inline-flex items-center rounded bg-[var(--backdrop-color)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--heading-color)] border border-[var(--border-color)] tabular-nums"
                    >
                      {cls.courseCode}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function GradtrakSidebar({
  plan,
  collapsed,
  onToggleCollapse,
  onToggleManualRequirement,
}: GradtrakSidebarProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    uc: false,
  });
  const [seniorExpanded, setSeniorExpanded] = useState(true);

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const stats = getPlanStats(plan);
  const engMatches = stats.allClasses.filter((c) => classMatchesTag(c, "English Communication"));
  const chnMatches = stats.allClasses.filter((c) => classMatchesTag(c, "University Chinese"));
  const pedMatches = stats.allClasses.filter((c) => classMatchesTag(c, "Physical Education"));

  return (
    <aside
      aria-label="GradTrak Requirements Sidebar"
      className={`relative shrink-0 h-full border-r border-[var(--border-color)] bg-[var(--foreground-color)] transition-[width] duration-300 ease-in-out flex flex-col ${
        collapsed
          ? "w-[60px]"
          : "w-full sm:w-[400px]"
      }`}
    >
      {/* Top Header Row */}
      <div
        className={`flex h-[60px] shrink-0 items-center border-b border-[var(--border-color)] ${
          collapsed ? "justify-center px-2" : "justify-between px-5"
        }`}
      >
        {!collapsed && (
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--heading-color)]">
            GradTrak
          </h1>
        )}
        <button
          type="button"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleCollapse}
          className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--heading-color)] hover:bg-[var(--button-hover-color)] cursor-pointer transition-colors"
        >
          <SidebarToggleIcon size={17} />
        </button>
      </div>

      {/* Scrollable Body (Hidden when collapsed) */}
      {!collapsed && (
        <div className="flex-1 overflow-y-auto bt-thin-scrollbar">
          {/* Overview Stats Grid (2fr 3fr matching live _grid_1g804_66) */}
          <div className="px-5 pt-5 pb-4">
            <div className="grid grid-cols-[2fr_3fr] gap-x-6 gap-y-3 text-[14px]">
              <span className="text-[var(--paragraph-color)]">Major(s)</span>
              <span className="font-medium text-[var(--heading-color)] leading-[1.35]">
                {plan.majors.length > 0 ? plan.majors.join(", ") : "None selected"}
              </span>

              <span className="text-[var(--paragraph-color)]">Minor(s)</span>
              <span className="font-medium text-[var(--heading-color)] leading-[1.35]">
                {plan.minors.length > 0 ? plan.minors.join(", ") : "None"}
              </span>

              <span className="text-[var(--paragraph-color)]">Total Units</span>
              <span className="font-medium text-[var(--heading-color)] tabular-nums">
                {stats.totalUnits}
              </span>

              <span className="text-[var(--paragraph-color)]">Transfer Units</span>
              <span className="font-medium text-[var(--heading-color)] tabular-nums">
                {stats.transferUnits}
              </span>

              <span className="text-[var(--paragraph-color)]">P/NP Total</span>
              <span className="font-medium text-[var(--heading-color)] tabular-nums">
                {stats.pnpTotal}
              </span>
            </div>

            {/* Two Info Disclaimers */}
            <div className="mt-5 space-y-2.5 text-[12px] leading-[1.45] text-[var(--paragraph-color)]">
              <div className="flex items-start gap-2">
                <InfoCircleIcon size={15} className="mt-0.5 shrink-0 text-[var(--paragraph-color)]" />
                <span>Future courses may not be offered each semester. Remember to check!</span>
              </div>
              <div className="flex items-start gap-2">
                <InfoCircleIcon size={15} className="mt-0.5 shrink-0 text-[var(--paragraph-color)]" />
                <span>
                  Requirements are modeled on CUHK-SZ undergraduate guidelines. Always verify with
                  your academic advisor or SIS.
                </span>
              </div>
            </div>
          </div>

          {/* Legend Row */}
          <div className="border-b border-[var(--border-color)] bg-[var(--backdrop-color)]/45 px-5 py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[var(--paragraph-color)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon size={12} className="text-[var(--emerald-500)]" />
                <span>Fulfilled</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon size={12} className="text-[var(--heading-color)]" />
                <span>Manually marked</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3.5 w-3.5 rounded-[3px] border border-dashed border-[var(--paragraph-color)]/45" />
                <span>Not fulfilled</span>
              </span>
            </div>
            <div className="mt-1.5 text-[12px] text-[var(--label-color)]">
              Click any checkmark inside a requirement section to toggle manual status.
            </div>
          </div>

          {/* 1. CUHK-SZ UNIVERSITY CORE Accordion */}
          <div className="border-b border-[var(--border-color)]">
            <button
              type="button"
              aria-expanded={!!openSections.uc}
              onClick={() => toggleSection("uc")}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-[12px] font-semibold uppercase tracking-[0.03em] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]/60 transition-colors cursor-pointer"
            >
              <span>UNIVERSITY CORE REQUIREMENTS</span>
              <span
                className={`transition-transform duration-200 ease-out ${
                  openSections.uc ? "rotate-90" : "rotate-0"
                }`}
              >
                <ChevronRightIcon size={14} />
              </span>
            </button>
            <div className="bt-accordion-grid" data-open={openSections.uc ? "true" : "false"}>
              <div className="bt-accordion-inner">
                <div className="space-y-1.5 px-5 pb-4">
                  <RequirementLeaf
                    reqId="uc-eng"
                    label="English Communication (ENG 1001 & 2001)"
                    current={engMatches.length}
                    target={2}
                    unitKind="courses"
                    matchingClasses={engMatches}
                    manuallyFulfilled={!!plan.manualFulfilled["uc-eng"]}
                    onToggleManual={onToggleManualRequirement}
                    defaultExpanded={true}
                  />
                  <RequirementLeaf
                    reqId="uc-chn"
                    label="University Chinese (CHN 1001)"
                    current={chnMatches.length}
                    target={1}
                    unitKind="courses"
                    matchingClasses={chnMatches}
                    manuallyFulfilled={!!plan.manualFulfilled["uc-chn"]}
                    onToggleManual={onToggleManualRequirement}
                    defaultExpanded={false}
                  />
                  <RequirementLeaf
                    reqId="uc-ped"
                    label="Physical Education (PED)"
                    current={pedMatches.length}
                    target={1}
                    unitKind="courses"
                    matchingClasses={pedMatches}
                    manuallyFulfilled={!!plan.manualFulfilled["uc-ped"]}
                    onToggleManual={onToggleManualRequirement}
                    defaultExpanded={false}
                  />
                  <RequirementLeaf
                    reqId="uc-min-units"
                    label="Minimum Total Units (CUHK-SZ Graduation)"
                    current={stats.totalUnits}
                    target={120}
                    unitKind="units"
                    manuallyFulfilled={!!plan.manualFulfilled["uc-min-units"]}
                    onToggleManual={onToggleManualRequirement}
                    defaultExpanded={true}
                  />

                  {/* Senior Residence Nested AND Group */}
                  <div className="pt-1">
                    <div className="flex items-start gap-2 py-1">
                      <RequirementCheckButton
                        reqId="uc-senior-res"
                        autoFulfilled={stats.preSeniorUnits >= 90 && stats.seniorUnits >= 24}
                        manuallyFulfilled={!!plan.manualFulfilled["uc-senior-res"]}
                        onToggle={onToggleManualRequirement}
                      />
                      <button
                        type="button"
                        onClick={() => setSeniorExpanded((v) => !v)}
                        className="flex flex-1 items-center justify-between text-left text-[13px] font-medium text-[var(--heading-color)] hover:opacity-80 cursor-pointer"
                      >
                        <span>Senior Residence</span>
                        <span
                          className={`text-[var(--paragraph-color)] transition-transform duration-200 ease-out ${
                            seniorExpanded ? "rotate-90" : "rotate-0"
                          }`}
                        >
                          <ChevronRightIcon size={13} />
                        </span>
                      </button>
                    </div>
                    <div className="bt-accordion-grid" data-open={seniorExpanded ? "true" : "false"}>
                      <div className="bt-accordion-inner">
                        <div className="mt-1 space-y-1">
                          <RequirementLeaf
                            reqId="uc-senior-pre"
                            label="Minimum 17 units in pre-senior columns"
                            current={stats.preSeniorUnits}
                            target={90}
                            unitKind="units"
                            manuallyFulfilled={!!plan.manualFulfilled["uc-senior-pre"]}
                            onToggleManual={onToggleManualRequirement}
                            defaultExpanded={true}
                            indented
                          />
                          <div className="pl-6 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--paragraph-color)]">
                            AND
                          </div>
                          <RequirementLeaf
                            reqId="uc-senior-post"
                            label="Minimum 24 units in senior columns"
                            current={stats.seniorUnits}
                            target={24}
                            unitKind="units"
                            manuallyFulfilled={!!plan.manualFulfilled["uc-senior-post"]}
                            onToggleManual={onToggleManualRequirement}
                            defaultExpanded={true}
                            indented
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. College Requirements Accordions */}
          {plan.colleges.map((college) => {
            const key = `college-${college}`;
            const isOpen = !!openSections[key];
            return (
              <div key={key} className="border-b border-[var(--border-color)]">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleSection(key)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-[12px] font-semibold uppercase tracking-[0.03em] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]/60 transition-colors cursor-pointer"
                >
                  <span>{getCollegeSectionTitle(college)}</span>
                  <span
                    className={`transition-transform duration-200 ease-out ${
                      isOpen ? "rotate-90" : "rotate-0"
                    }`}
                  >
                    <ChevronRightIcon size={14} />
                  </span>
                </button>
                <div className="bt-accordion-grid" data-open={isOpen ? "true" : "false"}>
                  <div className="bt-accordion-inner">
                    <div className="space-y-1.5 px-5 pb-4">
                      {BREADTH_REQUIREMENTS.map((req) => {
                        const matches = stats.allClasses.filter((c) =>
                          classMatchesTag(c, req.matchTag)
                        );
                        const fullReqId = `${key}-${req.id}`;
                        return (
                          <RequirementLeaf
                            key={fullReqId}
                            reqId={fullReqId}
                            label={req.label}
                            current={matches.length}
                            target={1}
                            unitKind="courses"
                            matchingClasses={matches}
                            manuallyFulfilled={!!plan.manualFulfilled[fullReqId]}
                            onToggleManual={onToggleManualRequirement}
                            defaultExpanded={true}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* 3. Major Accordions */}
          {plan.majors.map((major) => {
            const key = `major-${major}`;
            const isOpen = !!openSections[key];
            const reqs = getMajorRequirements(major);
            return (
              <div key={key} className="border-b border-[var(--border-color)]">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleSection(key)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-[12px] font-semibold uppercase tracking-[0.03em] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]/60 transition-colors cursor-pointer"
                >
                  <span>{major.toUpperCase()} MAJOR</span>
                  <span
                    className={`transition-transform duration-200 ease-out ${
                      isOpen ? "rotate-90" : "rotate-0"
                    }`}
                  >
                    <ChevronRightIcon size={14} />
                  </span>
                </button>
                <div className="bt-accordion-grid" data-open={isOpen ? "true" : "false"}>
                  <div className="bt-accordion-inner">
                    <div className="px-5 pb-4">
                      {reqs ? (
                        <div className="space-y-1.5">
                          {reqs.map((req) => {
                            const matches = stats.allClasses.filter((c) => {
                              const code = c.courseCode.toUpperCase();
                              if (req.matchCodes?.includes(code)) return true;
                              if (req.matchPrefix && code.startsWith(req.matchPrefix)) return true;
                              return false;
                            });
                            const current =
                              req.unitKind === "units"
                                ? matches.reduce((s, c) => s + (Number(c.units) || 0), 0)
                                : matches.length;
                            const fullReqId = `${key}-${req.id}`;
                            return (
                              <RequirementLeaf
                                key={fullReqId}
                                reqId={fullReqId}
                                label={req.label}
                                current={current}
                                target={req.target}
                                unitKind={req.unitKind}
                                matchingClasses={matches}
                                manuallyFulfilled={!!plan.manualFulfilled[fullReqId]}
                                onToggleManual={onToggleManualRequirement}
                                defaultExpanded={true}
                              />
                            );
                          })}
                        </div>
                      ) : (
                        <div className="space-y-2 pt-0.5 text-[13px] text-[var(--paragraph-color)]">
                          <p className="italic">Requirements for this major are coming soon.</p>
                          <p className="text-[12px] leading-[1.45]">
                            In the meantime, please refer to the official degree requirements from the
                            department website.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* 4. Minor Accordions */}
          {plan.minors.map((minor) => {
            const key = `minor-${minor}`;
            const isOpen = !!openSections[key];
            return (
              <div key={key} className="border-b border-[var(--border-color)]">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleSection(key)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-[12px] font-semibold uppercase tracking-[0.03em] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)]/60 transition-colors cursor-pointer"
                >
                  <span>{minor.toUpperCase()} MINOR</span>
                  <span
                    className={`transition-transform duration-200 ease-out ${
                      isOpen ? "rotate-90" : "rotate-0"
                    }`}
                  >
                    <ChevronRightIcon size={14} />
                  </span>
                </button>
                <div className="bt-accordion-grid" data-open={isOpen ? "true" : "false"}>
                  <div className="bt-accordion-inner">
                    <div className="space-y-2 px-5 pb-4 pt-0.5 text-[13px] text-[var(--paragraph-color)]">
                      <p className="italic">Requirements for this minor are coming soon.</p>
                      <p className="text-[12px] leading-[1.45]">
                        In the meantime, please refer to the official degree requirements from the
                        department website.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
