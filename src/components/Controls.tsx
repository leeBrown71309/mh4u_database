import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useLingui } from "@lingui/react/macro";
import type { ReactNode } from "react";

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label?: string;
  autoFocus?: boolean;
}

export function SearchField({ value, onChange, placeholder, label, autoFocus }: SearchFieldProps) {
  const { t } = useLingui();
  return (
    <label className="relative block">
      <span className="sr-only">{label ?? placeholder}</span>
      <MagnifyingGlass size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint" />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-[10px] border border-line bg-surface pr-9 pl-9 text-[15px] text-fg placeholder:text-faint focus:border-accent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t`Clear`}
          className="pressable absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-fg"
        >
          <X size={14} />
        </button>
      )}
    </label>
  );
}

export interface Option<V extends string> {
  value: V;
  label: ReactNode;
  count?: number;
}

interface ChoiceProps<V extends string> {
  options: Option<V>[];
  value: V;
  onChange: (value: V) => void;
  label: string;
}

/**
 * Segmented control for two to four exclusive choices (rank, hub). Buttons share the available
 * width and labels may wrap, so it never runs off a phone screen.
 */
export function Segmented<V extends string>({ options, value, onChange, label }: ChoiceProps<V>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex w-full gap-1 rounded-[10px] bg-surface-2 p-1 sm:w-auto">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`pressable flex min-h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[7px] px-3 py-1 text-center text-sm leading-tight font-medium sm:flex-none ${
              active ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            {option.label}
            {option.count !== undefined && <span className="tabular font-mono text-xs text-faint">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Pill chips for a handful of short values (stars, slots). They wrap onto new lines so every chip
 * stays visible; for long lists use <Select> instead.
 */
export function ChipGroup<V extends string>({ options, value, onChange, label }: ChoiceProps<V>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`pressable flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap ${
              active
                ? "border-accent bg-accent-soft font-medium text-accent"
                : "border-line bg-surface text-muted hover:border-faint hover:text-fg"
            }`}
          >
            {option.label}
            {option.count !== undefined && <span className="tabular font-mono text-xs opacity-70">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex h-8 cursor-pointer items-center gap-2 text-sm text-muted select-none hover:text-fg">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-[var(--accent)]"
      />
      {children}
    </label>
  );
}
