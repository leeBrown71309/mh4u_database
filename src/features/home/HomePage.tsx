import { Suspense } from "react";
import { Link } from "react-router";
import { Trans, useLingui } from "@lingui/react/macro";
import { useLingui as useLinguiRuntime } from "@lingui/react";
import { ArrowRight, Clock, MagnifyingGlass } from "@phosphor-icons/react";
import { useDataset } from "@/data/store";
import { EntityLink } from "@/components/EntityLink";
import { clearRecent, getRecent, usePreferencesVersion } from "@/lib/preferences";
import { useDocumentTitle } from "@/lib/hooks";
import { formatNumber } from "@/lib/format";
import { useSearch } from "@/features/search/SearchContext";
import { KIND_LABELS } from "@/features/search/kinds";
import { NAV_GROUPS, type NavItem } from "@/app/navigation";

/** Which `meta.counts` key gives the size of each section, when one does. */
const COUNT_KEYS: Record<string, string> = {
  "/monsters": "monsters",
  "/items": "items",
  "/weapons": "weapons",
  "/armor": "armor",
  "/decorations": "decorations",
  "/skills": "skills",
  "/quests": "quests",
  "/locations": "locations",
  "/combinations": "combinations",
};

function SearchHero() {
  const { open } = useSearch();
  return (
    <button
      type="button"
      onClick={open}
      className="pressable group flex h-14 w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 text-left shadow-[var(--shadow-pop)] hover:border-faint"
    >
      <MagnifyingGlass size={22} className="text-accent" />
      <span className="flex-1 truncate text-[15px] text-faint">
        <Trans>Monster, item, quest, weapon, skill...</Trans>
      </span>
      <kbd className="hidden rounded border border-line px-1.5 font-mono text-[11px] text-faint sm:block">Ctrl K</kbd>
    </button>
  );
}

function RecentlyViewed() {
  usePreferencesVersion();
  const { i18n } = useLinguiRuntime();
  const recent = getRecent().slice(0, 8);
  if (recent.length === 0) return null;
  return (
    <section className="mt-10">
      <div className="mb-2 flex items-center gap-2">
        <Clock size={16} className="text-faint" />
        <h2 className="text-sm font-medium text-muted">
          <Trans>Recently viewed</Trans>
        </h2>
        <button type="button" onClick={clearRecent} className="ml-auto text-xs text-faint hover:text-fg">
          <Trans>Clear</Trans>
        </button>
      </div>
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {recent.map((entry) => (
          <li key={`${entry.k}-${entry.id}`} className="border-b border-line">
            <EntityLink
              kind={entry.k}
              id={entry.id}
              iconSize={28}
              className="py-1.5"
              trailing={<span className="text-xs text-faint">{i18n._(KIND_LABELS[entry.k])}</span>}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SectionTile({ item, count }: { item: NavItem; count?: number }) {
  const { i18n } = useLinguiRuntime();
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className="pressable group flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 hover:border-faint"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
        <Icon size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{i18n._(item.label)}</span>
        {count !== undefined && (
          <span className="tabular block font-mono text-xs text-faint">{formatNumber(count, i18n.locale)}</span>
        )}
      </span>
      <ArrowRight size={16} className="text-faint transition-transform duration-150 group-hover:translate-x-0.5" />
    </Link>
  );
}

function SectionGrid() {
  const meta = useDataset("meta");
  const { i18n } = useLinguiRuntime();
  return (
    <div className="mt-10 space-y-8">
      {NAV_GROUPS.map((group) => (
        <section key={group.label.id}>
          <h2 className="mb-3 text-sm font-medium text-muted">{i18n._(group.label)}</h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => {
              const key = COUNT_KEYS[item.to];
              return <SectionTile key={item.to} item={item} count={key ? meta.counts[key] : undefined} />;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function HomePage() {
  const { t } = useLingui();
  useDocumentTitle(undefined);
  return (
    <div className="pt-2 lg:pt-6">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">MH4U Database</h1>
      <p className="mt-2 max-w-[60ch] text-muted">
        <Trans>
          Monsters, quests, items and gear of Monster Hunter 4 Ultimate, in French and English. Everything keeps
          working offline once loaded.
        </Trans>
      </p>
      <div className="mt-6 max-w-2xl">
        <SearchHero />
      </div>
      <Suspense fallback={null}>
        <RecentlyViewed />
      </Suspense>
      <Suspense fallback={<div className="mt-10 h-64" aria-label={t`Loading`} />}>
        <SectionGrid />
      </Suspense>
    </div>
  );
}
