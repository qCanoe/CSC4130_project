"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ThemePreference } from "@/lib/berkeleytime/types";
import {
  ArrowRightIcon,
  CloseIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  PersonIcon,
  SunIcon,
} from "./icons";

interface NavbarProps {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  onChangeTheme: (next: ThemePreference) => void;
  onOpenSignIn: () => void;
  onOpenHelp?: () => void;
  onResetDemo?: () => void;
  signedIn?: boolean;
  onSignOut?: () => void;
}

const NAV_ITEMS = [
  { label: "Catalog", href: "/catalog", match: "catalog" },
  { label: "Scheduler", href: "/schedules", match: "schedules" },
  { label: "Gradtrak", href: "/gradtrak/dashboard", match: "gradtrak" },
  { label: "Grades", href: "/grades", match: "grades" },
  { label: "Enrollment", href: "/enrollment", match: "enrollment" },
] as const;

export const Navbar = memo(function Navbar({
  theme,
  resolvedTheme,
  onChangeTheme,
  onOpenSignIn,
  onOpenHelp,
  onResetDemo,
  signedIn = false,
  onSignOut,
}: NavbarProps) {
  const pathname = usePathname();
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const themeRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const navItemRefs = useRef<Record<string, HTMLElement | null>>({});

  // Smooth sliding blue active underline bar
  const [activeBar, setActiveBar] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 0, width: 0, ready: false, animate: false });

  // Smooth sliding hover pill backdrop
  const [hoverPill, setHoverPill] = useState<{
    left: number;
    width: number;
    visible: boolean;
    animate: boolean;
  }>({ left: 0, width: 0, visible: false, animate: false });

  const activeMatch =
    pathname?.startsWith("/schedules")
      ? "schedules"
      : pathname?.startsWith("/gradtrak")
      ? "gradtrak"
      : pathname?.startsWith("/grades")
      ? "grades"
      : pathname?.startsWith("/enrollment")
      ? "enrollment"
      : pathname === "/" || pathname?.startsWith("/catalog")
      ? "catalog"
      : null;

  const isRouteActive = (match: string) => activeMatch === match;

  // Measure and smoothly slide the blue active underline whenever activeMatch changes
  useLayoutEffect(() => {
    const measure = () => {
      if (!activeMatch) {
        setActiveBar((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      const el = navItemRefs.current[activeMatch];
      if (!el || el.offsetWidth === 0) return;
      const nextLeft = el.offsetLeft + 10;
      const nextWidth = Math.max(0, el.offsetWidth - 20);
      setActiveBar((prev) => {
        if (prev.ready && prev.left === nextLeft && prev.width === nextWidth) {
          return prev;
        }
        return {
          left: nextLeft,
          width: nextWidth,
          ready: true,
          animate: prev.ready, // snap on first paint, glide smoothly on subsequent tab switches
        };
      });
    };
    measure();
    window.addEventListener("resize", measure);
    const container = navContainerRef.current;
    const ro =
      typeof ResizeObserver !== "undefined" && container
        ? new ResizeObserver(measure)
        : null;
    if (ro && container) ro.observe(container);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [activeMatch]);

  const handleNavItemEnter = (match: string) => {
    const el = navItemRefs.current[match];
    if (!el) return;
    setHoverPill((prev) => ({
      left: el.offsetLeft,
      width: el.offsetWidth,
      visible: true,
      animate: prev.visible,
    }));
  };

  const handleNavContainerLeave = () => {
    setHoverPill((prev) => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    if (themeMenuOpen || profileMenuOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [themeMenuOpen, profileMenuOpen]);

  return (
    <>
      <header className="relative z-[900] w-full shrink-0">
        {/* Main Navigation Bar (56px total with 12px padding) */}
        <nav
          aria-label="Main navigation"
          className="flex h-[56px] w-full items-center border-b border-[var(--border-color)] bg-[var(--foreground-color)] px-3"
        >
          <Link
            href="/catalog"
            className="bt-brand-wordmark ml-[10px] text-[var(--heading-color)] transition-opacity hover:opacity-80 no-underline"
          >
            PlanPlayground
          </Link>

          {/* Desktop Navigation Links (>= 992px) with sliding hover pill & sliding blue underline */}
          <div
            ref={navContainerRef}
            onMouseLeave={handleNavContainerLeave}
            className="relative ml-auto hidden min-[992px]:flex items-center gap-0.5"
          >
            {/* Gliding Hover Pill */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-[6px] bg-[var(--button-hover-color)]"
              style={{
                width: `${hoverPill.width}px`,
                transform: `translate3d(${hoverPill.left}px, 0, 0)`,
                opacity: hoverPill.visible ? 1 : 0,
                transition: hoverPill.animate
                  ? "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), width 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease"
                  : "opacity 140ms ease",
              }}
            />

            {/* Gliding Active Blue Bottom Underline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 -bottom-[12px] h-[2px] rounded-full bg-[var(--blue-500)]"
              style={{
                width: `${activeBar.width}px`,
                transform: `translate3d(${activeBar.left}px, 0, 0)`,
                opacity: activeBar.ready ? 1 : 0,
                transition: activeBar.animate
                  ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), width 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease"
                  : "opacity 160ms ease",
              }}
            />

            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.match);
              return (
                <Link
                  key={item.label}
                  ref={(el) => {
                    navItemRefs.current[item.match] = el;
                  }}
                  href={item.href}
                  data-active={active ? "true" : undefined}
                  onMouseEnter={() => handleNavItemEnter(item.match)}
                  className="bt-nav-item"
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right Controls (Mobile hamburger + Theme toggle + Sign in / Profile) */}
          <div className="ml-auto min-[992px]:ml-3 flex items-center gap-2.5">
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`inline-grid min-[992px]:hidden h-8 w-8 place-items-center rounded text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer ${
                mobileMenuOpen ? "bg-[var(--button-hover-color)] text-[var(--heading-color)]" : ""
              }`}
            >
              {mobileMenuOpen ? <CloseIcon size={16} /> : <MenuIcon size={18} />}
            </button>

            {/* Help button (? shortcut) */}
            {onOpenHelp && (
              <button
                type="button"
                aria-label="Open help guide"
                title="Help & shortcuts (?)"
                onClick={onOpenHelp}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-[14px] font-semibold text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
              >
                ?
              </button>
            )}

            {/* Theme Switcher Dropdown */}
            <div ref={themeRef} className="relative">
              <button
                type="button"
                aria-label="Toggle theme"
                aria-expanded={themeMenuOpen}
                onClick={() => setThemeMenuOpen((v) => !v)}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
              >
                {resolvedTheme === "dark" ? <MoonIcon size={17} /> : <SunIcon size={18} />}
              </button>

              {themeMenuOpen && (
                <div
                  role="menu"
                  className="bt-anim-dropdown-down absolute right-0 top-[calc(100%+6px)] z-[1000] min-w-[120px] rounded-lg border border-[var(--border-color)] bg-[var(--foreground-color)] p-1"
                  style={{ boxShadow: "var(--menu-shadow)" }}
                >
                  {(
                    [
                      { value: "light", label: "Light", icon: <SunIcon size={15} /> },
                      { value: "dark", label: "Dark", icon: <MoonIcon size={15} /> },
                      { value: "system", label: "System", icon: <MonitorIcon size={15} /> },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onChangeTheme(opt.value);
                        setThemeMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-[6px] px-3 py-1.5 text-[14px] cursor-pointer ${
                        theme === opt.value
                          ? "bg-[var(--blue-500-20)] text-[var(--blue-500)] font-medium"
                          : "text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sign in button or Signed-in User Button */}
            {signedIn ? (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  aria-label="Account menu"
                  aria-expanded={profileMenuOpen}
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="inline-flex h-8 min-w-[88px] items-center justify-center gap-2 rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium leading-none text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
                >
                  <span>CUHK-SZ</span>
                  <PersonIcon size={14} />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="bt-anim-dropdown-down absolute right-0 top-[calc(100%+6px)] z-[1000] min-w-[176px] rounded-lg border border-[var(--border-color)] bg-[var(--foreground-color)] p-1"
                    style={{ boxShadow: "var(--menu-shadow)" }}
                  >
                    <Link
                      href="/schedules"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex w-full items-center rounded-[6px] px-3 py-1.5 text-[14px] text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                    >
                      My Schedules
                    </Link>
                    <Link
                      href="/gradtrak/dashboard?bookmarks=1"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex w-full items-center rounded-[6px] px-3 py-1.5 text-[14px] text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                    >
                      Bookmarks
                    </Link>
                    <Link
                      href="/sis"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex w-full items-center rounded-[6px] px-3 py-1.5 text-[14px] text-[var(--paragraph-color)] no-underline hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                    >
                      Simulated SIS
                    </Link>
                    {onResetDemo && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onResetDemo();
                        }}
                        className="flex w-full items-center rounded-[6px] px-3 py-1.5 text-left text-[14px] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)] cursor-pointer"
                      >
                        Reset Sample Data
                      </button>
                    )}
                    {onSignOut && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onSignOut();
                        }}
                        className="flex w-full items-center rounded-[6px] px-3 py-1.5 text-left text-[14px] text-[var(--red-500)] hover:bg-[var(--button-hover-color)] cursor-pointer"
                      >
                        Sign Out
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenSignIn}
                className="inline-flex h-8 min-w-[88px] items-center justify-center gap-2 rounded-[4px] bg-[var(--blue-500)] px-3 text-[13px] font-medium leading-none text-white hover:bg-[var(--blue-hover)] active:bg-[var(--blue-700)] cursor-pointer"
              >
                <span>Sign in</span>
                <ArrowRightIcon size={14} />
              </button>
            )}
          </div>
        </nav>
      </header>

      {/* Mobile Full-screen Navigation Overlay (< 992px) */}
      {mobileMenuOpen && (
        <div className="bt-anim-fade fixed inset-0 z-[800] overflow-y-auto bg-[var(--foreground-color)] min-[992px]:hidden">
          <div className="flex flex-col gap-2 px-6 pt-[68px] pb-6">
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.match);
              const cls = `inline-flex items-center py-3 text-[24px] font-medium no-underline transition-opacity ${
                active
                  ? "text-[var(--heading-color)] opacity-50"
                  : "text-[var(--heading-color)] hover:opacity-70"
              }`;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cls}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
});
