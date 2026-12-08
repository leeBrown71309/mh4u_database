import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router";
import { GameIcon } from "./GameIcon";

interface PageHeaderProps {
  title: string;
  /** Name in the other language: players often cross-check with guides written in English. */
  subtitle?: string;
  icon?: string;
  iconSize?: number;
  meta?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, subtitle, icon, iconSize = 64, meta, children }: PageHeaderProps) {
  return (
    <header className="mb-6 flex items-start gap-4">
      {icon && (
        <div className="grid shrink-0 place-items-center rounded-xl bg-surface-2 p-2">
          <GameIcon path={icon} size={iconSize} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-faint">{subtitle}</p>}
        {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
        {children}
      </div>
    </header>
  );
}

interface SectionProps {
  id?: string;
  title: string;
  count?: number;
  actions?: ReactNode;
  children: ReactNode;
}

export function Section({ id, title, count, actions, children }: SectionProps) {
  return (
    <section id={id} className="scroll-mt-16 border-t border-line pt-5 pb-8 lg:scroll-mt-14">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-base font-semibold">
          {title}
          {count !== undefined && <span className="tabular ml-2 font-mono text-sm font-normal text-faint">{count}</span>}
        </h2>
        {actions && <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export interface Stat {
  label: string;
  value: ReactNode;
}

/** Key figures as a compact grid: label above value, numbers in mono for easy comparison. */
export function StatGrid({ stats }: { stats: Stat[] }) {
  // Each cell draws its right and bottom hairline; the list is pulled 1px past the frame so the
  // outer frame clips the last ones. An incomplete last row then shows plain surface, no filler.
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <dl className="-mr-px -mb-px grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]">
        {stats.map((stat) => (
          <div key={stat.label} className="border-r border-b border-line px-3.5 py-2.5">
            <dt className="text-xs text-faint">{stat.label}</dt>
            <dd className="tabular mt-0.5 font-mono text-[15px] font-medium">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Back to the top of the list when a filter changes (the filters live in the query string):
 * the results of a new filter start at the top, not wherever the previous list was scrolled to.
 */
function useScrollTopOnFilterChange() {
  const { search } = useLocation();
  const previous = useRef(search);
  useEffect(() => {
    if (previous.current === search) return;
    previous.current = search;
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }, [search]);
}

interface ListPageProps {
  title: string;
  count?: number;
  filters?: ReactNode;
  children: ReactNode;
}

/**
 * Container for list pages: title row + filter bar + content. The filter bar sticks on desktop
 * only: on a phone it would take a quarter of the screen for the whole scroll.
 */
export function ListPage({ title, count, filters, children }: ListPageProps) {
  useScrollTopOnFilterChange();
  return (
    <div>
      <div className="mb-4 flex items-baseline gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {count !== undefined && <span className="tabular font-mono text-sm text-faint">{count}</span>}
      </div>
      {filters && (
        <div className="mb-3 border-b border-line pt-1 pb-3 lg:sticky lg:top-0 lg:z-10 lg:bg-bg/90 lg:backdrop-blur">
          {filters}
        </div>
      )}
      {children}
    </div>
  );
}
