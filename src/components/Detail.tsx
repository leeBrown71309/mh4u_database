import { useState, type ReactNode } from "react";
import { useLingui } from "@lingui/react/macro";
import { NotFound } from "@/app/NotFoundPage";

export interface JumpLink {
  id: string;
  label: string;
  count?: number;
}

/**
 * In-page shortcuts to the sections of a long detail page. Sections without content are left out,
 * so every chip leads somewhere. Chips wrap so all of them stay visible; the bar only sticks on
 * desktop, where it fits on one line and does not eat a phone's screen height.
 */
export function JumpNav({ links }: { links: JumpLink[] }) {
  const { t } = useLingui();
  const visible = links.filter((link) => link.count === undefined || link.count > 0);
  if (visible.length < 3) return null;
  return (
    <nav
      aria-label={t`On this page`}
      className="mb-2 flex flex-wrap gap-1.5 border-b border-line py-2 lg:sticky lg:top-0 lg:z-10 lg:bg-bg/90 lg:backdrop-blur"
    >
      {visible.map((link) => (
        <a
          key={link.id}
          href={`#${link.id}`}
          className="pressable flex h-7 shrink-0 items-center rounded-full border border-line bg-surface px-3 text-[13px] text-muted hover:border-faint hover:text-fg"
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}

/** Renders the 404 page when a detail route points to an id that does not exist. */
export function RequireEntity<T>({ entity, children }: { entity: T | undefined | null; children: (entity: T) => ReactNode }) {
  if (entity === undefined || entity === null) return <NotFound />;
  return <>{children(entity)}</>;
}

/** Light list container: rows separated by hairlines, no card chrome. */
export function RowList({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-line">{children}</ul>;
}

export function Row({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <li className={`flex min-h-11 items-center gap-3 py-1.5 ${className}`}>{children}</li>;
}

/** Small muted text on the right side of a row (quantity, percentage). */
export function RowValue({ children }: { children: ReactNode }) {
  return <span className="tabular shrink-0 font-mono text-sm text-muted">{children}</span>;
}

/**
 * Long lists (an item rewarded by 80 quests) start collapsed so the sections below stay reachable;
 * one tap reveals the rest.
 */
export function ShowMore<T>({
  items,
  limit = 12,
  render,
  moreLabel,
}: {
  items: T[];
  limit?: number;
  render: (item: T, index: number) => ReactNode;
  moreLabel: (hidden: number) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, limit);
  return (
    <>
      <ul className="divide-y divide-line">{shown.map(render)}</ul>
      {!expanded && items.length > limit && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="pressable mt-2 h-9 rounded-[10px] border border-line px-3 text-sm text-muted hover:border-faint hover:text-fg"
        >
          {moreLabel(items.length - limit)}
        </button>
      )}
    </>
  );
}
