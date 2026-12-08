import { useDeferredValue, useMemo } from "react";
import { useLingui } from "@lingui/react/macro";
import { ArrowRight } from "@phosphor-icons/react";
import { useDataset } from "@/data/store";
import { indexByKind } from "@/data/selectors";
import { ListPage } from "@/components/Page";
import { SearchField, Segmented } from "@/components/Controls";
import { EmptyState } from "@/components/States";
import { EntityLink, EntityName } from "@/components/EntityLink";
import { RowValue } from "@/components/Detail";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";

type Shop = "wyporium" | "elder";

function TradeLine({ give, get, quantity, note }: { give: number; get: number; quantity?: number; note?: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-2 border-b border-line py-1.5 sm:grid-cols-[1fr_auto_1fr_auto]">
      <div className="min-w-0">
        <EntityLink kind="item" id={give} />
      </div>
      <ArrowRight size={14} className="text-faint" />
      <div className="min-w-0">
        <EntityLink kind="item" id={get} trailing={quantity ? <RowValue>×{quantity}</RowValue> : undefined} />
      </div>
      {note && <div className="col-span-3 text-xs text-faint sm:col-span-1 sm:text-right">{note}</div>}
    </li>
  );
}

export default function TradesPage() {
  const { t } = useLingui();
  const { trades } = useDataset("misc");
  const index = useDataset("index");
  const [shop, setShop] = useUrlState<Shop>("shop", "wyporium");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Trades`);

  const matches = useMemo(() => {
    const items = indexByKind(index).get("item");
    return (ids: number[]) =>
      matchesQuery(
        ids.flatMap((id) => {
          const name = items?.get(id)?.n;
          return name ? [name.en, name.fr] : [];
        }),
        deferredQuery,
      );
  }, [index, deferredQuery]);

  const wyporium = trades.wyporium.filter(([get, give]) => matches([get, give]));
  const elder = trades.veggieElder.filter(([give, get]) => matches([give, get]));
  const count = shop === "wyporium" ? wyporium.length : elder.length;

  return (
    <ListPage
      title={t`Trades`}
      count={count}
      filters={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:w-72">
            <SearchField value={query} onChange={setQuery} placeholder={t`Filter items`} />
          </div>
          <Segmented
            label={t`Trader`}
            value={shop}
            onChange={setShop}
            options={[
              { value: "wyporium", label: t`Wyporium` },
              { value: "elder", label: t`Veggie Elder` },
            ]}
          />
        </div>
      }
    >
      <p className="mb-3 text-sm text-faint">{t`Left: what you hand in. Right: what you receive.`}</p>
      {count === 0 ? (
        <EmptyState title={t`No trade matches this filter.`} />
      ) : (
        <ul>
          {shop === "wyporium"
            ? wyporium.map(([get, give, quest], position) => (
                <TradeLine
                  key={position}
                  give={give}
                  get={get}
                  note={quest > 0 ? <EntityName kind="quest" id={quest} /> : undefined}
                />
              ))
            : elder.map(([give, get, quantity, location], position) => (
                <TradeLine
                  key={position}
                  give={give}
                  get={get}
                  quantity={quantity}
                  note={<EntityName kind="location" id={location} />}
                />
              ))}
        </ul>
      )}
    </ListPage>
  );
}
