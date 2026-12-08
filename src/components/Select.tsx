import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";

export interface SelectOption<V extends string> {
  value: V;
  /** Plain text: shown in the list and read by screen readers. */
  label: string;
  /** Optional visual next to the label (game icon, note colours). */
  icon?: ReactNode;
  count?: number;
}

interface SelectProps<V extends string> {
  /** Accessible name of the control, also shown as the list heading. */
  label: string;
  value: V;
  options: SelectOption<V>[];
  onChange: (value: V) => void;
  className?: string;
}

/** Widest the list may be, and the gap kept from the screen edges on phones. */
const LIST_MAX_WIDTH = 352;
const SCREEN_MARGIN = 16;

/**
 * Dropdown for filters with many values (weapon types, item types, note sets). Unlike a row of
 * chips it never overflows the screen, and unlike a native <select> it can show game icons.
 * Keyboard: arrows, Home/End, Enter or Space to pick, Escape or Tab to close.
 */
export function Select<V extends string>({ label, value, options, onChange, className = "" }: SelectProps<V>) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [alignRight, setAlignRight] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value) ?? options[0];

  const openList = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    // Open towards the side with room, so the list never runs off a phone screen.
    setAlignRight(!!rect && rect.left + LIST_MAX_WIDTH > window.innerWidth - SCREEN_MARGIN && rect.right > LIST_MAX_WIDTH);
    setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
    setOpen(true);
  };

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const pick = (option: SelectOption<V>) => {
    onChange(option.value);
    close(true);
  };

  useLayoutEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onTriggerKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openList();
    }
  };

  const onListKeyDown = (event: KeyboardEvent) => {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(activeIndex + 1, last),
      ArrowUp: Math.max(activeIndex - 1, 0),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActiveIndex(moves[event.key]!);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) pick(option);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") {
      close(false);
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${selected?.label ?? ""}`}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onTriggerKeyDown}
        className="pressable flex h-10 w-full items-center gap-2 rounded-[10px] border border-line bg-surface pr-2.5 pl-3 text-left text-[15px] hover:border-faint"
      >
        {selected?.icon && <span className="flex shrink-0 items-center">{selected.icon}</span>}
        <span className="min-w-0 flex-1 truncate">{selected?.label}</span>
        {selected?.count !== undefined && (
          <span className="tabular shrink-0 font-mono text-xs text-faint">{selected.count}</span>
        )}
        <CaretDown
          size={16}
          className={`shrink-0 text-faint transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${listId}-${activeIndex}`}
          onKeyDown={onListKeyDown}
          className={`absolute top-full z-30 mt-1.5 max-h-[min(24rem,60dvh)] w-max max-w-[min(22rem,calc(100vw-2rem))] min-w-full overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-pop)] transition-[opacity,transform] duration-150 ease-[var(--ease-out)] outline-none starting:scale-[0.97] starting:opacity-0 ${
            alignRight ? "right-0 origin-top-right" : "left-0 origin-top-left"
          }`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                data-active={index === activeIndex}
                onPointerMove={() => setActiveIndex(index)}
                onClick={() => pick(option)}
                className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[15px] data-[active=true]:bg-surface-2"
              >
                {option.icon && <span className="flex shrink-0 items-center">{option.icon}</span>}
                <span className={`min-w-0 flex-1 ${isSelected ? "font-medium text-accent" : ""}`}>{option.label}</span>
                {option.count !== undefined && (
                  <span className="tabular shrink-0 font-mono text-xs text-faint">{option.count}</span>
                )}
                <Check size={16} className={`shrink-0 text-accent ${isSelected ? "" : "invisible"}`} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
