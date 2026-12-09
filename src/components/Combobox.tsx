import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useLingui } from "@lingui/react/macro";
import { CaretDown, X } from "@phosphor-icons/react";
import { matchesQuery } from "@/lib/search";

export interface ComboboxOption {
  value: string;
  label: string;
  /** Second line, also searched (the skill tree of a skill, its points) */
  hint?: string;
}

interface ComboboxProps {
  /** Accessible name of the field */
  label: string;
  placeholder: string;
  options: ComboboxOption[];
  /** Selected value; `null` keeps the field empty after each choice (a field that adds to a list) */
  value: string | null;
  onChange: (value: string | null) => void;
  /** Most options shown at once: typing narrows the list, scrolling hundreds of rows does not help. */
  limit?: number;
  className?: string;
}

const DEFAULT_LIMIT = 50;

/**
 * Text field with suggestions, for long lists (144 skill trees, 300 skills): typing a few letters
 * beats scrolling a native list. Accents and case are ignored, French and English both match.
 * Keyboard: arrows to move, Enter to pick, Escape to close.
 */
export function Combobox({ label, placeholder, options, value, onChange, limit = DEFAULT_LIMIT, className = "" }: ComboboxProps) {
  const { t } = useLingui();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selected = options.find((option) => option.value === value);
  const [text, setText] = useState(selected?.label ?? "");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const deferredText = useDeferredValue(text);

  // Show the selected label again when the selection changes from outside or the field closes.
  useEffect(() => {
    if (!open) setText(selected?.label ?? "");
  }, [open, selected?.label]);

  // While the text is still the selected label, every option is shown: the user browses.
  const query = deferredText === selected?.label ? "" : deferredText;
  const matches = useMemo(
    () => options.filter((option) => matchesQuery([option.label, option.hint], query)).slice(0, limit),
    [options, query, limit],
  );

  useEffect(() => setActiveIndex(0), [query]);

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

  const pick = (option: ComboboxOption) => {
    onChange(option.value);
    setOpen(false);
    // A field that adds to a list stays ready for the next entry.
    if (value === null) {
      setText("");
      inputRef.current?.focus();
    } else {
      inputRef.current?.blur();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) setOpen(true);
      const last = matches.length - 1;
      setActiveIndex((index) => (event.key === "ArrowDown" ? Math.min(index + 1, last) : Math.max(index - 1, 0)));
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      const option = matches[activeIndex];
      if (option) pick(option);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[activeIndex] ? `${listId}-${activeIndex}` : undefined}
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
        }}
        onFocus={(event) => {
          setOpen(true);
          // Typing replaces the current choice instead of adding to its label.
          event.target.select();
        }}
        onKeyDown={onKeyDown}
        // Option clicks keep the focus (see below), so a blur means Tab or a tap elsewhere.
        onBlur={() => setOpen(false)}
        className="h-10 w-full rounded-[10px] border border-line bg-surface pr-16 pl-3 text-[15px] text-fg placeholder:text-faint focus:border-accent focus:outline-none"
      />
      <div className="absolute inset-y-0 right-1 flex items-center">
        {(selected || text) && (
          <button
            type="button"
            onClick={() => {
              setText("");
              if (value !== null) onChange(null);
              inputRef.current?.focus();
            }}
            aria-label={t`Clear`}
            className="pressable grid size-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-fg"
          >
            <X size={14} />
          </button>
        )}
        <CaretDown size={16} aria-hidden className={`mr-1.5 text-faint transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-[min(20rem,50dvh)] overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-pop)]"
        >
          {matches.length === 0 ? (
            <li className="px-2.5 py-3 text-sm text-faint">{t`No match for "${text}".`}</li>
          ) : (
            matches.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                data-active={index === activeIndex}
                // Keeps the focus in the field: the click would otherwise blur it first.
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setActiveIndex(index)}
                onClick={() => pick(option)}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 data-[active=true]:bg-surface-2"
              >
                <span className={`block text-[15px] ${option.value === value ? "font-medium text-accent" : ""}`}>
                  {option.label}
                </span>
                {option.hint && <span className="block text-xs text-faint">{option.hint}</span>}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
