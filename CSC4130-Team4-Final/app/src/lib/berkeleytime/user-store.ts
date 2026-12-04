"use client";

import { buildCourseUrl, buildGradesUrlForCourse, buildEnrollmentUrlForCourse } from "./format-utils";
import { CATALOG_INDEX, getCoursesByCode } from "./catalog-store";
import type { CatalogCourse } from "./types";

const BOOKMARKS_KEY = "pp-bookmarks";
const ALERTS_KEY = "pp-alerts";
const BOOKMARKS_EVENT = "pp-bookmarks-updated";
const ALERTS_EVENT = "pp-alerts-updated";

// In-memory cache to avoid repeated synchronous localStorage.getItem + JSON.parse
const idListCache = new Map<string, string[]>();
let storageListenerAttached = false;

function ensureCacheSync() {
  if (storageListenerAttached || typeof window === "undefined") return;
  storageListenerAttached = true;
  window.addEventListener("storage", (e: StorageEvent) => {
    if (!e.key || e.key === BOOKMARKS_KEY) idListCache.delete(BOOKMARKS_KEY);
    if (!e.key || e.key === ALERTS_KEY) idListCache.delete(ALERTS_KEY);
  });
  window.addEventListener(BOOKMARKS_EVENT, () => idListCache.delete(BOOKMARKS_KEY));
  window.addEventListener(ALERTS_EVENT, () => idListCache.delete(ALERTS_KEY));
}

function readIdList(key: string): string[] {
  if (typeof window === "undefined") return [];
  ensureCacheSync();
  const cached = idListCache.get(key);
  if (cached) return cached;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      idListCache.set(key, []);
      return [];
    }
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
    idListCache.set(key, list);
    return list;
  } catch {
    return [];
  }
}

function writeIdList(key: string, eventName: string, ids: string[]): void {
  if (typeof window === "undefined") return;
  ensureCacheSync();
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
    idListCache.set(key, ids);
    window.dispatchEvent(new CustomEvent(eventName));
  } catch {
    // ignore storage quota errors
  }
}

export function loadBookmarkIds(): string[] {
  return readIdList(BOOKMARKS_KEY);
}

export function loadBookmarkedCourses(): CatalogCourse[] {
  const idSet = new Set(readIdList(BOOKMARKS_KEY));
  if (idSet.size === 0) return [];
  return CATALOG_INDEX.courses.filter((c) => idSet.has(c.id));
}

export function toggleBookmarkId(courseId: string): {
  bookmarked: boolean;
  ids: string[];
} {
  const current = readIdList(BOOKMARKS_KEY);
  const exists = current.includes(courseId);
  const next = exists
    ? current.filter((id) => id !== courseId)
    : [courseId, ...current];
  writeIdList(BOOKMARKS_KEY, BOOKMARKS_EVENT, next);
  return { bookmarked: !exists, ids: next };
}

export function subscribeBookmarksSync(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === BOOKMARKS_KEY) {
      idListCache.delete(BOOKMARKS_KEY);
      listener();
    }
  };
  window.addEventListener(BOOKMARKS_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(BOOKMARKS_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function loadAlertIds(): string[] {
  return readIdList(ALERTS_KEY);
}

export function toggleAlertId(courseId: string): {
  notifying: boolean;
  ids: string[];
} {
  const current = readIdList(ALERTS_KEY);
  const exists = current.includes(courseId);
  const next = exists
    ? current.filter((id) => id !== courseId)
    : [courseId, ...current];
  writeIdList(ALERTS_KEY, ALERTS_EVENT, next);
  return { notifying: !exists, ids: next };
}

export function subscribeAlertsSync(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === ALERTS_KEY) {
      idListCache.delete(ALERTS_KEY);
      listener();
    }
  };
  window.addEventListener(ALERTS_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ALERTS_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Resolves a course code like "CSC 3150" or "DDA 3020" to its local Catalog URL in O(1).
 * Prefers the latest offering (e.g. Fall 2026), falling back to `/catalog`.
 */
export function findCatalogCourseUrlByCode(courseCode: string): string {
  const matches = getCoursesByCode(courseCode);
  if (matches.length === 0) return "/catalog";
  let preferred = matches[0];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    if (m.year === 2026 && m.semester === "Fall") {
      preferred = m;
      break;
    }
    if (m.year > preferred.year) preferred = m;
  }
  return buildCourseUrl(preferred);
}

export { buildGradesUrlForCourse, buildEnrollmentUrlForCourse };
