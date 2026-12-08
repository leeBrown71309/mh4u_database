import { Link } from "react-router";
import type { ReactNode } from "react";
import { useDataset } from "@/data/store";
import { indexByKind } from "@/data/selectors";
import { entityHref } from "@/data/links";
import type { EntityKind, IndexEntry } from "@/data/schema";
import { useLocaleText } from "@/i18n/useLocaleText";
import { QUEST_HUBS, useLabels } from "@/i18n/labels";
import { GameIcon } from "./GameIcon";

export function useIndexEntry(kind: EntityKind, id: number): IndexEntry | undefined {
  const index = useDataset("index");
  return indexByKind(index).get(kind)?.get(id);
}

interface EntityLinkProps {
  kind: EntityKind;
  id: number;
  iconSize?: number;
  /** Extra content on the right (quantity, percentage). */
  trailing?: ReactNode;
  /** Show the name in the other language under the main name. */
  showOther?: boolean;
  className?: string;
}

/** Icon + name link to any entity, resolved through the global index. */
export function EntityLink({ kind, id, iconSize = 24, trailing, showOther = false, className = "" }: EntityLinkProps) {
  const entry = useIndexEntry(kind, id);
  const { tr, other } = useLocaleText();
  const label = useLabels();
  if (!entry) return <span className="text-faint">#{id}</span>;
  // Several quests share a name across hubs: the hub and stars tell them apart.
  const questInfo = entry.k === "quest" ? `${label(QUEST_HUBS, entry.c)}${entry.r ? ` · ${entry.r}★` : ""}` : undefined;
  const secondary = showOther ? other(entry.n) : questInfo;
  return (
    <Link
      to={entityHref(kind, id)}
      className={`group flex min-w-0 items-center gap-2.5 rounded-lg py-1 pr-1 text-fg hover:text-accent ${className}`}
    >
      {entry.ic && <GameIcon path={entry.ic} size={iconSize} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate">{tr(entry.n)}</span>
        {secondary && <span className="block truncate text-xs text-faint">{secondary}</span>}
      </span>
      {trailing}
    </Link>
  );
}

/** Inline name only (no icon), for use inside sentences and table cells. */
export function EntityName({ kind, id }: { kind: EntityKind; id: number }) {
  const entry = useIndexEntry(kind, id);
  const { tr } = useLocaleText();
  if (!entry) return <span className="text-faint">#{id}</span>;
  return (
    <Link to={entityHref(kind, id)} className="text-fg underline decoration-line underline-offset-4 hover:text-accent">
      {tr(entry.n)}
    </Link>
  );
}
