"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

interface HoverTooltipProps {
  children: ReactNode;
  content: ReactNode | (() => ReactNode);
  title?: string;
  compact?: boolean;
  interactive?: boolean;
  allowClickToggle?: boolean;
  align?: "start" | "center" | "end";
  side?: "bottom" | "top";
  openDelay?: number;
  closeDelay?: number;
  maxWidth?: number;
  className?: string;
}

export function HoverTooltip({
  children,
  content,
  title,
  compact = false,
  interactive = false,
  allowClickToggle = false,
  align = "start",
  side = "bottom",
  openDelay = 220,
  closeDelay = 120,
  maxWidth = 264,
  className = "",
}: HoverTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placedTop: boolean } | null>(
    null
  );
  const triggerRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const estWidth = Math.min(maxWidth, vw - 24);
    const estHeight = compact ? 44 : 150;

    let left = rect.left;
    if (align === "center") {
      left = rect.left + rect.width / 2 - estWidth / 2;
    } else if (align === "end") {
      left = rect.right - estWidth;
    }
    left = Math.max(12, Math.min(left, vw - estWidth - 12));

    let placedTop = side === "top";
    if (!placedTop && rect.bottom + 8 + estHeight > vh - 12 && rect.top > estHeight + 16) {
      placedTop = true;
    }

    const top = placedTop ? rect.top - 8 : rect.bottom + 8;
    setCoords({ top, left, placedTop });
  }, [align, compact, maxWidth, side]);

  const scheduleOpen = useCallback(() => {
    clearTimers();
    openTimer.current = window.setTimeout(() => {
      updatePosition();
      setOpen(true);
    }, openDelay);
  }, [clearTimers, openDelay, updatePosition]);

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
    }, closeDelay);
  }, [clearTimers, closeDelay]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updatePosition();
    const onOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        (!cardRef.current || !cardRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("scroll", onScrollOrResize, { capture: true, passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    document.addEventListener("mousedown", onOutsideClick);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
      document.removeEventListener("mousedown", onOutsideClick);
    };
  }, [open, updatePosition]);

  const handleClick = allowClickToggle
    ? (e: React.MouseEvent) => {
        e.stopPropagation();
        clearTimers();
        if (!open) {
          updatePosition();
          setOpen(true);
        } else {
          setOpen(false);
        }
      }
    : undefined;

  const resolvedContent = open
    ? typeof content === "function"
      ? content()
      : content
    : null;

  return (
    <span
      ref={triggerRef}
      className={`inline-flex items-center ${className}`}
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
      onFocus={scheduleOpen}
      onBlur={scheduleClose}
      onClick={handleClick}
    >
      {children}
      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={cardRef}
            role="tooltip"
            onMouseEnter={interactive ? clearTimers : undefined}
            onMouseLeave={interactive ? scheduleClose : undefined}
            onClick={(e) => e.stopPropagation()}
            className="bt-anim-fade fixed z-[1150] rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] text-left"
            style={{
              top: coords.top,
              left: coords.left,
              maxWidth,
              transform: coords.placedTop ? "translateY(-100%)" : undefined,
              boxShadow: "var(--tooltip-shadow)",
              pointerEvents: interactive ? "auto" : "none",
            }}
          >
            {compact ? (
              <div className="px-3 py-2 text-[13px] font-medium leading-[1.35] text-[var(--heading-color)]">
                {resolvedContent}
              </div>
            ) : title ? (
              <>
                <div className="border-b border-[var(--border-color)] px-3 py-2 text-[13px] font-medium leading-[1.25] text-[var(--heading-color)]">
                  {title}
                </div>
                <div className="p-3 text-[13px] font-normal leading-[1.5] text-[var(--secondary-color)]">
                  {resolvedContent}
                </div>
              </>
            ) : (
              resolvedContent
            )}
          </div>,
          document.body
        )}
    </span>
  );
}
