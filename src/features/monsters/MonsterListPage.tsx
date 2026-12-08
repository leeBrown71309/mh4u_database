import { useDeferredValue, useMemo } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import { useDataset } from "@/data/store";
import { entityHref } from "@/data/links";
import { GameIcon } from "@/components/GameIcon";
import { ListPage } from "@/components/Page";
import { SearchField, Segmented } from "@/components/Controls";
import { EmptyState } from "@/components/States";
import { useLocaleText } from "@/i18n/useLocaleText";
import { SPECIES, useLabels } from "@/i18n/labels";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";

type SizeFilter = "large" | "small" | "all";

export default function MonsterListPage() {
  const { t } = useLingui();
  const monsters = useDataset("monsters");
  const { tr, other } = useLocaleText();
  const label = useLabels();
  const [size, setSize] = useUrlState<SizeFilter>("size", "large");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Monsters`);

  const visible = useMemo(
    () =>
      monsters.filter(
        (monster) =>
          (size === "all" || monster.size === size) &&
          matchesQuery([monster.name.en, monster.name.fr], deferredQuery),
      ),
    [monsters, size, deferredQuery],
  );

  return (
    <ListPage
      title={t`Monsters`}
      count={visible.length}
      filters={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:w-72">
            <SearchField value={query} onChange={setQuery} placeholder={t`Filter monsters`} />
          </div>
          <Segmented
            label={t`Size`}
            value={size}
            onChange={setSize}
            options={[
              { value: "large", label: t`Large` },
              { value: "small", label: t`Small` },
              { value: "all", label: t`All` },
            ]}
          />
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No monster matches this filter.`} />
      ) : (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((monster) => (
            <li key={monster.id}>
              <Link
                to={entityHref("monster", monster.id)}
                className="pressable flex h-full items-center gap-3 rounded-xl border border-line bg-surface p-2.5 hover:border-faint"
              >
                <GameIcon path={monster.icon} size={52} />
                <span className="min-w-0">
                  <span className="block text-[15px] leading-tight font-medium">{tr(monster.name)}</span>
                  <span className="mt-0.5 block truncate text-xs text-faint">
                    {monster.species ? label(SPECIES, monster.species) : other(monster.name)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}
