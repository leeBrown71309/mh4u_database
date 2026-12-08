import { useDeferredValue, useMemo } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import type { Item } from "@/data/schema";
import { useDataset } from "@/data/store";
import { entityHref } from "@/data/links";
import { ListPage } from "@/components/Page";
import { SearchField } from "@/components/Controls";
import { Select } from "@/components/Select";
import { EmptyState } from "@/components/States";
import { VirtualRows } from "@/components/VirtualRows";
import { GameIcon } from "@/components/GameIcon";
import { RarityBadge } from "@/components/Badges";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ITEM_TYPES, useLabels } from "@/i18n/labels";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";

const ROW_HEIGHT = 56;

function ItemRow({ item }: { item: Item }) {
  const { tr, other } = useLocaleText();
  const label = useLabels();
  const secondary = other(item.name);
  return (
    <Link
      to={entityHref("item", item.id)}
      className="flex h-full items-center gap-3 border-b border-line hover:text-accent"
    >
      <GameIcon path={item.icon} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate">{tr(item.name)}</span>
        {secondary && <span className="block truncate text-xs text-faint">{secondary}</span>}
      </span>
      <span className="hidden text-xs text-faint sm:block">{label(ITEM_TYPES, item.type)}</span>
      <span className="w-9 text-right">
        <RarityBadge rarity={item.rarity} />
      </span>
    </Link>
  );
}

export default function ItemListPage() {
  const { t } = useLingui();
  const items = useDataset("items");
  const label = useLabels();
  const [type, setType] = useUrlState("type", "all");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Items`);

  const typeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
    return [...counts.entries()]
      .map(([value, count]) => ({ value, label: label(ITEM_TYPES, value), count }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [items, label]);

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (type === "all" || item.type === type) && matchesQuery([item.name.en, item.name.fr], deferredQuery),
      ),
    [items, type, deferredQuery],
  );

  return (
    <ListPage
      title={t`Items`}
      count={visible.length}
      filters={
        <div className="grid gap-2 sm:grid-cols-2 lg:flex">
          <div className="lg:w-72">
            <SearchField value={query} onChange={setQuery} placeholder={t`Filter items`} />
          </div>
          <Select
            className="lg:w-64"
            label={t`Item type`}
            value={type}
            onChange={setType}
            options={[{ value: "all", label: t`All types`, count: items.length }, ...typeOptions]}
          />
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No item matches this filter.`} />
      ) : (
        <VirtualRows
          items={visible}
          rowHeight={ROW_HEIGHT}
          getKey={(item) => item.id}
          renderRow={(item) => <ItemRow item={item} />}
        />
      )}
    </ListPage>
  );
}
