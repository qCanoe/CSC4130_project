"use client";

import { buildCourseUrl, CATALOG_DATA } from "./utils";
import type { CatalogCourse } from "./types";

const BOOKMARKS_KEY = "bt-bookmarks";
const ALERTS_KEY = "bt-alerts";
const BOOKMARKS_EVENT = "bt-bookmarks-updated";
const ALERTS_EVENT = "bt-alerts-updated";

function readIdList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return [];
  }
}

function writeIdList(key: string, eventName: string, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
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
  return CATALOG_DATA.courses.filter((c) => idSet.has(c.id));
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
    if (e.key === BOOKMARKS_KEY) listener();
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
    if (e.key === ALERTS_KEY) listener();
  };
  window.addEventListener(ALERTS_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ALERTS_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Resolves a course code like "COMPSCI 61A" or "DATA C8" to its local Catalog URL.
 * Prefers the latest offering (e.g. Spring 2027), falling back to `/catalog`.
 */
export function findCatalogCourseUrlByCode(courseCode: string): string {
  const norm = courseCode.trim().toUpperCase().replace(/\s+/g, " ");
  if (!norm) return "/catalog";
  const matches = CATALOG_DATA.courses.filter(
    (c) => `${c.subject} ${c.courseNumber}`.toUpperCase() === norm
  );
  if (matches.length === 0) return "/catalog";
  // Prefer Spring 2027, otherwise highest year
  const preferred =
    matches.find((c) => c.year === 2027 && c.semester === "Spring") ??
    [...matches].sort((a, b) => b.year - a.year)[0];
  return buildCourseUrl(preferred);
}

export function buildGradesUrlForCourse(subject: string, courseNumber: string): string {
  return `/grades?input=${encodeURIComponent(`${subject} ${courseNumber}`)}`;
}

export function buildEnrollmentUrlForCourse(
  subject: string,
  courseNumber: string,
  semester?: string,
  year?: number
): string {
  if (semester && year) {
    return `/enrollment?input=${encodeURIComponent(
      `${subject};${courseNumber};T;${year}:${semester}:1;001`
    )}`;
  }
  return `/enrollment?input=${encodeURIComponent(`${subject} ${courseNumber}`)}`;
}
