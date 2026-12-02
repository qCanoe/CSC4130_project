"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDownIcon, CloseIcon, SearchIcon } from "./icons";

export interface ComboboxOption {
  value: string;
  label: string;
  searchText?: string;
}

interface AnalyticsComboboxProps {
  value: string | null;
  options: ComboboxOption[];
  placeholder: string;
  searchPlaceholder?: string;
  groupHeading?: string;
  searchable?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onChange: (value: string | null) => void;
  className?: string;
  ariaLabel?: string;
}

export function AnalyticsCombobox({
  value,
  options,
  placeholder,
  searchPlaceholder = "Search...",
  groupHeading,
  searchable = true,
  clearable = false,
  disabled = false,
  open: controlledOpen,
  onOpenChange,
  onChange,
  className = "",
  ariaLabel,
}: AnalyticsComboboxProps) {
  const listboxId = useId();
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const setOpen = (next: boolean) => {
    if (disabled && next) return;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
    if (!next) {
      setQuery("");
      setActiveIndex(0);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      if (searchable) {
        inputRef.current?.focus();
      }
    }, 10);

    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, searchable]);

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.trim().toLowerCase();
    const compact = q.replace(/\s+/g, "");
    const words = q.split(/\s+/).filter(Boolean);
    return options.filter((opt) => {
      const hay = (opt.searchText ?? opt.label).toLowerCase();
      const hayCompact = hay.replace(/\s+/g, "");
      return (
        hay.includes(q) ||
        hayCompact.includes(compact) ||
        words.every((w) => hay.includes(w))
      );
    });
  }, [options, query, searchable]);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  const handleSelect = (opt: ComboboxOption) => {
    onChange(opt.value);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      handleSelect(filtered[activeIndex]);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger button matching exact Berkeleytime 44px Select trigger */}
      <div
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel ?? placeholder}
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen(!isOpen);
        }}
        onKeyDown={handleKeyDown}
        className={`flex h-[44px] w-full items-center rounded-[4px] bg-[var(--foreground-color)] pl-4 pr-2.5 text-[14px] transition-[border-color,box-shadow,opacity] duration-100 select-none ${
          disabled
            ? "cursor-not-allowed border border-[var(--border-color)] opacity-50"
            : isOpen
              ? "cursor-pointer border-2 border-[var(--blue-500)] pl-[15px] pr-[9px]"
              : "cursor-pointer border border-[var(--border-color)] hover:border-[var(--label-color)]"
        }`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption
              ? "text-[var(--heading-color)]"
              : "text-[var(--label-color)]"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        {clearable && selectedOption && !disabled && (
          <button
            type="button"
            aria-label="Clear selection"
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
            className="mr-1.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--heading-color)] opacity-75 hover:bg-[var(--button-hover-color)] hover:opacity-100 cursor-pointer"
          >
            <CloseIcon size={13} />
          </button>
        )}

        <span
          aria-hidden="true"
          className="mx-1.5 h-4 w-[1px] shrink-0 bg-[var(--border-color)]"
        />
        <ChevronDownIcon
          size={15}
          className={`shrink-0 text-[var(--paragraph-color)] transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </div>

      {/* Popover menu matching Radix Popover + cmdk */}
      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          className="bt-anim-dropdown-down absolute left-0 top-[calc(100%+6px)] z-[600] w-full min-w-[200px] overflow-hidden rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)]"
          style={{ boxShadow: "var(--menu-shadow)" }}
        >
          {searchable && (
            <div className="flex items-center gap-2 border-b border-[var(--border-color)] px-3 py-2.5">
              <SearchIcon size={14} className="shrink-0 text-[var(--label-color)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-[14px] text-[var(--heading-color)] placeholder:text-[var(--label-color)] outline-none"
              />
            </div>
          )}

          <div
            ref={listRef}
            className="bt-thin-scrollbar max-h-[260px] overflow-y-auto p-1.5"
          >
            {groupHeading && filtered.length > 0 && (
              <div className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.5px] text-[var(--label-color)]">
                {groupHeading}
              </div>
            )}

            {filtered.length === 0 ? (
              <div className="px-3 py-5 text-center text-[13px] text-[var(--paragraph-color)]">
                No results found.
              </div>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`flex w-full items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[14px] transition-colors duration-75 cursor-pointer ${
                      isSelected
                        ? "bg-[var(--blue-500-20)] font-medium text-[var(--blue-500)]"
                        : isHighlighted
                          ? "bg-[var(--button-hover-color)] text-[var(--heading-color)]"
                          : "text-[var(--heading-color)] hover:bg-[var(--button-hover-color)]"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
