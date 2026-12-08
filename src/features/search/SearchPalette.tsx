import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Trans, useLingui } from "@lingui/react/macro";
import { useLingui as useLinguiRuntime } from "@lingui/react";
import { ArrowLeft, Clock, MagnifyingGlass, X } from "@phosphor-icons/react";
import { useDataset } from "@/data/store";
import { indexByKind } from "@/data/selectors";
import { entityHref } from "@/data/links";
import type { EntityKind, IndexEntry } from "@/data/schema";
import { searchIndex } from "@/lib/search";
import { getRecent, usePreferencesVersion } from "@/lib/preferences";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ARMOR_SLOTS, ITEM_TYPES, QUEST_HUBS, WEAPON_CLASSES, useLabels } from "@/i18n/labels";
import { GameIcon } from "@/components/GameIcon";
import { QuestStars, RarityBadge } from "@/components/Badges";
import { KIND_FILTERS, KIND_LABELS } from "./kinds";
import { useSearch } from "./SearchContext";

const RESULT_LIMIT = 50;

function ResultRow({ entry, active, onSelect }: { entry: IndexEntry; active: boolean; onSelect: () => void }) {
  const { i18n } = useLinguiRuntime();
  const { tr, other } = useLocaleText();
  const label = useLabels();
  const category =
    entry.k === "item"
      ? label(ITEM_TYPES, entry.c)
      : entry.k === "weapon"
        ? label(WEAPON_CLASSES, entry.c)
        : entry.k === "armor"
          ? label(ARMOR_SLOTS, entry.c)
          : entry.k === "quest"
            ? label(QUEST_HUBS, entry.c)
            : i18n._(KIND_LABELS[entry.k]);
  const secondary = other(entry.n);
  return (
    <li role="option" aria-selected={active}>
      <button
        type="button"
        onClick={onSelect}
        data-active={active}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left data-[active=true]:bg-surface-2"
      >
        <GameIcon path={entry.ic} size={32} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] text-fg">{tr(entry.n)}</span>
          <span className="block truncate text-xs text-faint">
            {category}
            {secondary && <span className="text-faint/80"> / {secondary}</span>}
          </span>
        </span>
        {entry.k === "quest" ? <QuestStars stars={entry.r ?? 0} /> : entry.r ? <RarityBadge rarity={entry.r} /> : null}
      </button>
    </li>
  );
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const { t, i18n } = useLingui();
  const navigate = useNavigate();
  const index = useDataset("index");
  usePreferencesVersion();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | EntityKind>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const deferredQuery = useDeferredValue(query);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo<IndexEntry[]>(() => {
    if (!deferredQuery.trim()) {
      const lookup = indexByKind(index);
      return getRecent()
        .map((recent) => lookup.get(recent.k)?.get(recent.id))
        .filter((entry): entry is IndexEntry => !!entry && (kind === "all" || entry.k === kind));
    }
    return searchIndex(index, deferredQuery, { kinds: kind === "all" ? undefined : [kind], limit: RESULT_LIMIT }).map(
      (result) => result.entry,
    );
  }, [index, deferredQuery, kind]);

  useEffect(() => setActiveIndex(0), [deferredQuery, kind]);

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const select = (entry: IndexEntry) => {
    onClose();
    navigate(entityHref(entry.k, entry.id));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      select(results[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  };

  const showingRecent = !deferredQuery.trim();

  return (
    <div onKeyDown={onKeyDown} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <button
          type="button"
          onClick={onClose}
          aria-label={t`Close search`}
          className="pressable grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 md:hidden"
        >
          <ArrowLeft size={20} />
        </button>
        <MagnifyingGlass size={20} className="hidden shrink-0 text-faint md:block" />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t`Search monsters, items, quests, gear...`}
          aria-label={t`Search the database`}
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-faint focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t`Clear`}
            className="pressable grid size-8 place-items-center rounded-lg text-faint hover:bg-surface-2 hover:text-fg"
          >
            <X size={16} />
          </button>
        )}
        <kbd className="hidden rounded border border-line px-1.5 py-0.5 font-mono text-[11px] text-faint md:block">Esc</kbd>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-line px-3 py-2">
        {KIND_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setKind(filter.value)}
            aria-pressed={kind === filter.value}
            className={`pressable h-7 shrink-0 rounded-full px-3 text-[13px] ${
              kind === filter.value ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-surface-2 hover:text-fg"
            }`}
          >
            {i18n._(filter.label)}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {showingRecent && results.length > 0 && (
          <p className="flex items-center gap-1.5 px-3 pt-1 pb-2 text-xs font-medium text-faint">
            <Clock size={14} />
            <Trans>Recently viewed</Trans>
          </p>
        )}
        {results.length > 0 ? (
          <ul id="search-results" role="listbox" ref={listRef}>
            {results.map((entry, position) => (
              <ResultRow
                key={`${entry.k}-${entry.id}`}
                entry={entry}
                active={position === activeIndex}
                onSelect={() => select(entry)}
              />
            ))}
          </ul>
        ) : (
          <p className="px-3 py-10 text-center text-sm text-faint">
            {showingRecent ? (
              <Trans>Type a name in French or English. Accents are optional.</Trans>
            ) : (
              <Trans>No result for "{deferredQuery}".</Trans>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Global search. No open/close animation on purpose: it is used dozens of times per session,
 * often from the keyboard, and must feel instant.
 */
export function SearchPalette() {
  const { isOpen, close } = useSearch();

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-40 md:p-4 md:pt-[12vh]" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={close} aria-hidden />
      <div className="relative mx-auto flex h-full w-full flex-col bg-surface md:h-auto md:max-h-[70vh] md:max-w-2xl md:rounded-2xl md:border md:border-line md:shadow-[var(--shadow-pop)]">
        <Suspense fallback={<div className="h-40" />}>
          <PaletteBody onClose={close} />
        </Suspense>
      </div>
    </div>
  );
}
