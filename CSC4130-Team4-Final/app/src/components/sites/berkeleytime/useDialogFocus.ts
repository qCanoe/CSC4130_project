"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

interface UseDialogFocusOptions {
  /** Keep Tab / Shift+Tab cycling inside the dialog container (default: true). */
  trapFocus?: boolean;
  /** Whether the dialog/drawer is currently mounted/open (default: true). */
  active?: boolean;
}

/**
 * Manages accessible dialog/drawer focus lifecycle (Verification Record §2.2 #3):
 * 1. Saves the triggering HTMLElement on open.
 * 2. Moves focus cleanly inside the dialog on open.
 * 3. Optionally traps Tab / Shift+Tab within the dialog.
 * 4. Restores focus to the triggering element on close / Esc instead of dropping to <body>.
 */
export function useDialogFocus(
  containerRef: RefObject<HTMLElement | null>,
  options: UseDialogFocusOptions = {}
) {
  const { trapFocus = true, active = true } = options;

  useEffect(() => {
    if (!active || typeof document === "undefined") return;

    const capturedContainer = containerRef.current;
    const triggerEl =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const rafId = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;
      if (container.contains(document.activeElement)) return;
      const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const first = focusables[0] ?? container;
      first.focus({ preventScroll: true });
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!trapFocus || e.key !== "Tab") return;
      const container = containerRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);

      if (focusables.length === 0) {
        e.preventDefault();
        container.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement;

      if (e.shiftKey) {
        if (current === first || !container.contains(current)) {
          e.preventDefault();
          last.focus();
        }
      } else if (current === last || !container.contains(current)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", handleKeyDown);

      // Restore focus cleanly if focus is currently inside the closing dialog or fell to <body>
      const container = capturedContainer;
      const activeNow = document.activeElement;
      const shouldRestore =
        !activeNow ||
        activeNow === document.body ||
        (container !== null && container.contains(activeNow));

      if (shouldRestore) {
        if (triggerEl && triggerEl.isConnected && !triggerEl.hasAttribute("disabled")) {
          triggerEl.focus({ preventScroll: true });
        } else {
          const fallback = document.querySelector<HTMLElement>(
            "main, header button, header a"
          );
          fallback?.focus({ preventScroll: true });
        }
      }
    };
  }, [active, containerRef, trapFocus]);
}
