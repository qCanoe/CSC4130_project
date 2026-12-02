"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { ThemePreference } from "@/lib/berkeleytime/types";
import {
  loadSignedIn,
  saveSignedIn,
  subscribeScheduleSync,
} from "@/lib/berkeleytime/scheduler-store";
import { Navbar } from "./Navbar";

type RouteGroup =
  | "catalog"
  | "schedules"
  | "gradtrak"
  | "grades"
  | "enrollment"
  | "editor"
  | "compare"
  | "other";

interface BerkeleytimeShellContextValue {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (next: ThemePreference) => void;
  signedIn: boolean;
  signIn: () => void;
  signOut: () => void;
}

const BerkeleytimeShellContext = createContext<BerkeleytimeShellContextValue | null>(null);

export function useBerkeleytimeShell(): BerkeleytimeShellContextValue {
  const ctx = useContext(BerkeleytimeShellContext);
  if (!ctx) {
    throw new Error("useBerkeleytimeShell must be used inside BerkeleytimeShell");
  }
  return ctx;
}

function getRouteGroup(pathname: string): RouteGroup {
  if (pathname === "/" || pathname.startsWith("/catalog")) return "catalog";
  if (pathname === "/schedules") return "schedules";
  if (pathname.startsWith("/schedules/") && pathname.endsWith("/compare")) return "compare";
  if (pathname.startsWith("/schedules/")) return "editor";
  if (pathname.startsWith("/gradtrak")) return "gradtrak";
  if (pathname.startsWith("/grades")) return "grades";
  if (pathname.startsWith("/enrollment")) return "enrollment";
  return "other";
}

export function BerkeleytimeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const routeGroup = getRouteGroup(pathname);

  const [theme, setThemeState] = useState<ThemePreference>("light");
  const [systemDark, setSystemDark] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean>(() =>
    pathname.startsWith("/gradtrak")
  );
  const [shellToast, setShellToast] = useState<string | null>(null);
  const transitionClass = "bt-page-fade";

  const resolvedTheme: "light" | "dark" =
    theme === "system" ? (systemDark ? "dark" : "light") : theme;

  // Hydrate persisted theme, OS media query, and auth once on mount
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMqChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onMqChange);

    const hydrate = () => {
      setSystemDark(mq.matches);
      try {
        const storedTheme = window.localStorage.getItem(
          "bt-theme"
        ) as ThemePreference | null;
        if (
          storedTheme === "light" ||
          storedTheme === "dark" ||
          storedTheme === "system"
        ) {
          setThemeState(storedTheme);
        }
        const storedAuth = window.localStorage.getItem("bt-demo-auth");
        if (storedAuth === null && window.location.pathname.startsWith("/gradtrak")) {
          saveSignedIn(true);
          setSignedIn(true);
        } else {
          setSignedIn(loadSignedIn());
        }
      } catch {
        // ignore storage errors
      }
    };

    const timer = window.setTimeout(hydrate, 0);
    const unsubAuth = subscribeScheduleSync(() => setSignedIn(loadSignedIn()));

    return () => {
      window.clearTimeout(timer);
      mq.removeEventListener("change", onMqChange);
      unsubAuth();
    };
  }, []);

  // Apply resolved theme to body[data-theme]
  useEffect(() => {
    document.body.setAttribute("data-theme", resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    if (!shellToast) return;
    const t = window.setTimeout(() => setShellToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [shellToast]);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    try {
      window.localStorage.setItem("bt-theme", next);
    } catch {
      // ignore
    }
  }, []);

  const signIn = useCallback(() => {
    saveSignedIn(true);
    setSignedIn(true);
    setShellToast("Signed in as Oski (Local Demo)");
  }, []);

  const signOut = useCallback(() => {
    saveSignedIn(false);
    setSignedIn(false);
    setShellToast("Signed out");
  }, []);

  const contextValue = useMemo<BerkeleytimeShellContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      signedIn,
      signIn,
      signOut,
    }),
    [theme, resolvedTheme, setTheme, signedIn, signIn, signOut]
  );

  const hideGlobalNavbar = routeGroup === "editor" || routeGroup === "compare";
  const isScrollableRoute = routeGroup === "schedules" || routeGroup === "grades";

  return (
    <BerkeleytimeShellContext.Provider value={contextValue}>
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--background-color)]">
        {!hideGlobalNavbar && (
          <Navbar
            theme={theme}
            resolvedTheme={resolvedTheme}
            onChangeTheme={setTheme}
            onOpenSignIn={signIn}
            signedIn={signedIn}
            onSignOut={signOut}
          />
        )}

        <div
          key={routeGroup}
          className={`flex min-h-0 flex-1 flex-col ${
            isScrollableRoute
              ? "overflow-y-auto overflow-x-hidden bt-thin-scrollbar"
              : "overflow-hidden"
          } ${transitionClass}`}
        >
          {children}
        </div>

        {shellToast && (
          <div
            role="status"
            className="bt-anim-toast fixed bottom-5 left-1/2 z-[1400] -translate-x-1/2 rounded-[8px] bg-[var(--heading-color)] px-4 py-2 text-[13px] font-medium text-[var(--foreground-color)] shadow-lg"
          >
            {shellToast}
          </div>
        )}
      </div>
    </BerkeleytimeShellContext.Provider>
  );
}
