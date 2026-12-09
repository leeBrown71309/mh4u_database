import { Suspense, useEffect, type ReactNode } from "react";
import { useLingui } from "@lingui/react/macro";
import { ArrowLeft, X } from "@phosphor-icons/react";
import { SearchField } from "@/components/Controls";

interface PickerSheetProps {
  title: string;
  query: string;
  onQueryChange: (query: string) => void;
  searchPlaceholder: string;
  onClose: () => void;
  /** Filters shown under the search field */
  filters?: ReactNode;
  children: ReactNode;
}

/**
 * Full-screen list to choose a piece of gear on phones, a centred panel on larger screens.
 * No open animation: players open it many times per build and it must feel instant.
 */
export function PickerSheet({ title, query, onQueryChange, searchPlaceholder, onClose, filters, children }: PickerSheetProps) {
  const { t } = useLingui();

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 md:p-4 md:pt-[8vh]" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <div className="relative mx-auto flex h-full w-full flex-col bg-surface md:h-[80vh] md:max-w-2xl md:rounded-2xl md:border md:border-line md:shadow-[var(--shadow-pop)]">
        <div className="space-y-2 border-b border-line px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-3 md:pt-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onClose}
              aria-label={t`Close`}
              className="pressable grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg md:hidden"
            >
              <ArrowLeft size={20} />
            </button>
            <h2 id="picker-title" className="min-w-0 flex-1 truncate px-1 text-base font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t`Close`}
              className="pressable hidden size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg md:grid"
            >
              <X size={18} />
            </button>
          </div>
          <SearchField value={query} onChange={onQueryChange} placeholder={searchPlaceholder} />
          {filters}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[env(safe-area-inset-bottom)]">
          <Suspense fallback={<div className="h-40" />}>{children}</Suspense>
        </div>
      </div>
    </div>
  );
}

/** One choice of a picker: the whole row is the button. */
export function PickerRow({
  onSelect,
  selected,
  children,
}: {
  onSelect: () => void;
  selected?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected || undefined}
        className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-surface-2 aria-[current]:bg-accent-soft"
      >
        {children}
      </button>
    </li>
  );
}
