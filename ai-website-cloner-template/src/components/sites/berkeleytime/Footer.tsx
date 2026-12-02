"use client";

import Link from "next/link";
import type { ThemePreference } from "@/lib/berkeleytime/types";
import { MonitorIcon, MoonIcon, SunIcon } from "./icons";

interface FooterProps {
  theme: ThemePreference;
  onChangeTheme: (next: ThemePreference) => void;
}

const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/berkeleytime/" },
  { label: "Discord", href: "https://discord.gg/berkeleytime" },
  { label: "GitHub", href: "https://github.com/asuc-octo/berkeleytime" },
] as const;

const OFFERING_LINKS = [
  { label: "Courses", href: "/catalog", local: true },
  { label: "Curated Classes", href: "https://berkeleytime.com/curated", local: false },
  { label: "Scheduler", href: "/schedules", local: true },
  { label: "Gradtrak", href: "/gradtrak/dashboard", local: true },
  { label: "Grades", href: "/grades", local: true },
  { label: "Enrollment", href: "/enrollment", local: true },
] as const;

const ABOUT_LINKS = [
  { label: "Our Team", href: "https://berkeleytime.com/about" },
  { label: "OCTO", href: "https://octo.asuc.org/" },
  { label: "Privacy Policy", href: "https://berkeleytime.com/legal/privacy" },
  { label: "Terms of Service", href: "https://berkeleytime.com/legal/terms" },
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
              Berkeleytime
            </Link>
            <p className="mt-2 mb-0 text-[14px] text-[var(--paragraph-color)]">
              An ASUC OCTO project
            </p>
            <a
              href="https://berkeleytime.instatus.com"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex h-8 w-fit items-center gap-1.5 rounded-[8px] bg-[var(--button-hover-color)] px-2.5 text-[14px] font-medium text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[var(--green-500)]"
              />
              <span>All systems operational</span>
            </a>
          </div>

          {/* Right 3 Columns */}
          <div className="flex flex-wrap gap-12 md:gap-16">
            <div className="flex flex-col gap-3">
              <div className="text-[14px] font-medium text-[var(--heading-color)]">
                Socials
              </div>
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap text-[14px] text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <div className="text-[14px] font-medium text-[var(--heading-color)]">
                Offerings
              </div>
              {OFFERING_LINKS.map((item) =>
                item.local ? (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="whitespace-nowrap text-[14px] text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap text-[14px] text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
                  >
                    {item.label}
                  </a>
                )
              )}
            </div>

            <div className="flex flex-col gap-3">
              <div className="text-[14px] font-medium text-[var(--heading-color)]">
                About Us
              </div>
              {ABOUT_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap text-[14px] text-[var(--paragraph-color)] no-underline hover:text-[var(--heading-color)]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & 3-Icon Theme Switcher */}
        <div className="flex items-center justify-between py-6 text-[14px] text-[var(--paragraph-color)]">
          <span>© 2026, Berkeleytime.</span>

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
