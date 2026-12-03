"use client";

/* Lightweight shell auth & sync helpers with ZERO catalog JSON dependencies. */

export const SCHEDULES_STORAGE_KEY = "pp-schedules-v1";
export const HISTORY_STORAGE_KEY = "pp-history-v1";
export const RELEASED_SEATS_KEY = "pp-released-seats-v1";
export const PREVIEW_TIP_SEEN_KEY = "pp-preview-tip-seen-v1";
export const AUTH_STORAGE_KEY = "pp-demo-auth";
export const SYNC_EVENT = "pp-schedules-updated";

export function loadSignedIn(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
    // Default signed-in for zero-friction reviewer access unless explicitly signed out ("0")
    if (stored === null) return true;
    return stored === "1";
  } catch {
    return true;
  }
}

export function saveSignedIn(signedIn: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, signedIn ? "1" : "0");
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function resetAllDemoData(): void {
  if (typeof window === "undefined") return;
  try {
    // Removing SCHEDULES_STORAGE_KEY causes loadSchedules() to lazily rebuild Fall 2026 defaults
    window.localStorage.removeItem(SCHEDULES_STORAGE_KEY);
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    window.localStorage.removeItem(RELEASED_SEATS_KEY);
    window.localStorage.removeItem(PREVIEW_TIP_SEEN_KEY);
    window.localStorage.removeItem("pp-gradtrak-v1");
    window.localStorage.removeItem("pp-bookmarks");
    window.localStorage.removeItem("pp-alerts");
    window.localStorage.setItem(AUTH_STORAGE_KEY, "1");
    window.dispatchEvent(new Event(SYNC_EVENT));
    window.dispatchEvent(new CustomEvent("pp-bookmarks-updated"));
    window.dispatchEvent(new CustomEvent("pp-alerts-updated"));
  } catch {
    // ignore
  }
}

export function subscribeScheduleSync(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(SYNC_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(SYNC_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
