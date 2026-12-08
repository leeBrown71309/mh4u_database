import { useDeferredValue, useMemo } from "react";
import { useLingui } from "@lingui/react/macro";
import { useDataset } from "@/data/store";
import { indexByKind } from "@/data/selectors";
import { ListPage } from "@/components/Page";
import { SearchField } from "@/components/Controls";
import { EmptyState } from "@/components/States";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";
import { CombinationLine } from "./CombinationLine";

export default function CombinationsPage() {
  const { t } = useLingui();
  const combinations = useDataset("combining");
  const index = useDataset("index");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Combinations`);

  // A recipe matches when the result or either ingredient matches, in French or English.
  const visible = useMemo(() => {
    const items = indexByKind(index).get("item");
    return combinations.filter((row) =>
      matchesQuery(
        [row[0], row[1], row[2]].flatMap((id) => {
          const name = items?.get(id)?.n;
          return name ? [name.en, name.fr] : [];
        }),
        deferredQuery,
      ),
    );
  }, [combinations, index, deferredQuery]);

  return (
    <ListPage
      title={t`Combinations`}
      count={visible.length}
      filters={
        <div className="sm:w-80">
          <SearchField value={query} onChange={setQuery} placeholder={t`Result or ingredient`} />
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No combination uses this item.`} />
      ) : (
        <ul className="divide-y divide-line">
          {visible.map((row, position) => (
            <CombinationLine key={position} row={row} />
          ))}
        </ul>
      )}
    </ListPage>
  );
}
