"use client";

import Link from "next/link";
import type { ThemePreference } from "@/lib/berkeleytime/types";
import { MonitorIcon, MoonIcon, SunIcon } from "./icons";

interface FooterProps {
  theme: ThemePreference;
  onChangeTheme: (next: ThemePreference) => void;
}

const OFFERING_LINKS = [
  { label: "Catalog", href: "/catalog" },
  { label: "Scheduler", href: "/schedules" },
  { label: "GradTrak", href: "/gradtrak/dashboard" },
  { label: "Grades", href: "/grades" },
  { label: "Enrollment", href: "/enrollment" },
] as const;

const PLANNING_LINKS = [
  { label: "Fall 2026 · My Plan", href: "/schedules/fall-2026-main" },
  { label: "Compare Options", href: "/schedules/fall-2026-main/compare" },
  { label: "Simulated SIS Portal", href: "/sis" },
] as const;

export function Footer({ theme, onChangeTheme }: FooterProps) {
  return (
    <footer className="w-full px-6 md:px-10">
      <div className="mx-auto w-full max-w-[1136px]">
        {/* Top Footer Content */}
        <div className="flex flex-wrap justify-between gap-12 md:gap-16 border-t border-[var(--border-color)] py-16">
          {/* Left Brand + Status Badge */}
          <div className="flex flex-col">
            <Link
              href="/catalog"
              className="bt-brand-wordmark w-fit text-[var(--heading-color)] no-underline transition-opacity hover:opacity-80"
            >
              PlanPlayground
            </Link>
            <p className="mt-2 mb-0 text-[14px] text-[var(--paragraph-color)]">
              CSC4130 Human-Machine Interaction · Team 4 (CUHK-SZ)
            </p>
            <Link
              href="/sis"
              className="mt-4 inline-flex h-8 w-fit items-center gap-1.5 rounded-[8px] bg-[var(--button-hover-color)] px-2.5 text-[14px] font-medium text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[var(--green-500)]"
              />
              <span>Planning tool · Simulated Fall 2026 SIS data</span>
            </Link>
          </div>

          {/* Right Columns */}
          <div className="flex flex-wrap gap-12 md:gap-16">
            <div className="flex flex-col gap-3">
              <div className="text-[14px] font-medium text-[var(--heading-color)]">
                Workspace
              </div>
              {OFFERING_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="whitespace-nowrap text-[14px] text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <div className="text-[14px] font-medium text-[var(--heading-color)]">
                Quick Flows
              </div>
              {PLANNING_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="whitespace-nowrap text-[14px] text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & 3-Icon Theme Switcher */}
        <div className="flex items-center justify-between py-6 text-[14px] text-[var(--paragraph-color)]">
          <span>© 2026 PlanPlayground · CUHK-SZ CSC4130 Team 4.</span>

          <div
            role="tablist"
            aria-label="Color theme"
            className="inline-flex items-center gap-[2px] rounded-[8px] bg-[var(--button-hover-color)] p-[2px]"
          >
            {(
              [
                { value: "system", label: "System theme", icon: <MonitorIcon size={14} /> },
                { value: "light", label: "Light theme", icon: <SunIcon size={14} /> },
                { value: "dark", label: "Dark theme", icon: <MoonIcon size={14} /> },
              ] as const
            ).map((opt) => {
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-label={opt.label}
                  aria-selected={active}
                  onClick={() => onChangeTheme(opt.value)}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-[6px] cursor-pointer ${
                    active
                      ? "bg-[var(--foreground-color)] text-[var(--heading-color)] shadow-[0_3px_2px_#0000000f,0_3px_8px_#00000026,0_0_1px_#0000000a]"
                      : "text-[var(--label-color)] hover:text-[var(--paragraph-color)]"
                  }`}
                >
                  {opt.icon}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
