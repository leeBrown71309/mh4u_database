import type { ReactNode } from "react";
import { useLingui } from "@lingui/react/macro";
import type { Item } from "@/data/schema";
import { useDataset } from "@/data/store";
import {
  byId,
  combinationsByIngredient,
  combinationsByResult,
  dropsByItem,
  gatheringByItem,
  rewardsByItem,
} from "@/data/selectors";
import { PageHeader, Section, StatGrid } from "@/components/Page";
import { Pill, RarityBadge } from "@/components/Badges";
import { EntityLink, EntityName } from "@/components/EntityLink";
import { JumpNav, RequireEntity, RowValue, ShowMore } from "@/components/Detail";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ITEM_TYPES, useLabels } from "@/i18n/labels";
import { formatNumber } from "@/lib/format";
import { useDocumentTitle, useRecordVisit, useRouteId } from "@/lib/hooks";
import { CombinationLine } from "./CombinationLine";
import { Gathering, MonsterDrops, QuestRewards } from "./ItemSources";

/** Group heading separating "how to get" from "what it is for" on long pages. */
function PartHeading({ children }: { children: ReactNode }) {
  return <h2 className="mt-4 mb-1 text-xs font-semibold tracking-wide text-accent uppercase">{children}</h2>;
}

function ItemDetail({ item }: { item: Item }) {
  const { t, i18n } = useLingui();
  const { tr, other, isFallback } = useLocaleText();
  const label = useLabels();
  const drops = useDataset("drops");
  const gathering = useDataset("gathering");
  const questRewards = useDataset("quest-rewards");
  const combinations = useDataset("combining");
  const usage = useDataset("usage")[String(item.id)];
  const { trades } = useDataset("misc");
  useDocumentTitle(tr(item.name));
  useRecordVisit("item", item.id);

  const dropRows = dropsByItem(drops).get(item.id) ?? [];
  const gatherRows = gatheringByItem(gathering).get(item.id) ?? [];
  const rewardRows = rewardsByItem(questRewards).get(item.id) ?? [];
  const madeBy = combinationsByResult(combinations).get(item.id) ?? [];
  const usedIn = combinationsByIngredient(combinations).get(item.id) ?? [];
  const wyporiumGet = trades.wyporium.filter((row) => row[0] === item.id);
  const wyporiumGive = trades.wyporium.filter((row) => row[1] === item.id);
  const elderGet = trades.veggieElder.filter((row) => row[1] === item.id);
  const elderGive = trades.veggieElder.filter((row) => row[0] === item.id);
  const tradesIn = wyporiumGet.length + elderGet.length;
  const tradesOut = wyporiumGive.length + elderGive.length;
  const crafting = (usage?.weapons?.length ?? 0) + (usage?.armor?.length ?? 0) + (usage?.decorations?.length ?? 0);
  const hasSources = dropRows.length + gatherRows.length + rewardRows.length + madeBy.length + tradesIn > 0;
  const hasUses = usedIn.length + crafting + tradesOut > 0;
  const more = (hidden: number) => t`Show ${hidden} more`;

  return (
    <article>
      <PageHeader
        title={tr(item.name)}
        subtitle={other(item.name)}
        icon={item.icon}
        meta={
          <>
            <Pill>{label(ITEM_TYPES, item.type)}</Pill>
            <RarityBadge rarity={item.rarity} />
          </>
        }
      >
        {item.description && (
          <p className={`mt-3 max-w-[65ch] text-sm leading-relaxed text-muted ${isFallback(item.description) ? "italic" : ""}`}>
            {tr(item.description)}
          </p>
        )}
      </PageHeader>

      <div className="mb-6">
        <StatGrid
          stats={[
            { label: t`Sell price`, value: `${formatNumber(item.sell, i18n.locale)} z` },
            { label: t`Buy price`, value: item.buy ? `${formatNumber(item.buy, i18n.locale)} z` : "·" },
            { label: t`Carry limit`, value: item.carry },
          ]}
        />
      </div>

      <JumpNav
        links={[
          { id: "drops", label: t`Monsters`, count: dropRows.length },
          { id: "gathering", label: t`Gathering`, count: gatherRows.length },
          { id: "quest-rewards", label: t`Quest rewards`, count: rewardRows.length },
          { id: "made-by", label: t`Combining`, count: madeBy.length },
          { id: "trades-in", label: t`Trades`, count: tradesIn },
          { id: "used-in", label: t`Combines into`, count: usedIn.length },
          { id: "crafting", label: t`Crafting`, count: crafting },
        ]}
      />

      {hasSources ? <PartHeading>{t`How to get it`}</PartHeading> : null}
      {dropRows.length > 0 && (
        <Section id="drops" title={t`Monster rewards`}>
          <MonsterDrops rows={dropRows} conditions={drops.conditions} />
        </Section>
      )}
      {gatherRows.length > 0 && (
        <Section id="gathering" title={t`Gathering`}>
          <Gathering rows={gatherRows} />
        </Section>
      )}
      {rewardRows.length > 0 && (
        <Section id="quest-rewards" title={t`Quest rewards`} count={rewardRows.length}>
          <QuestRewards rows={rewardRows} />
        </Section>
      )}
      {madeBy.length > 0 && (
        <Section id="made-by" title={t`Combining`}>
          <ul className="divide-y divide-line">
            {madeBy.map((row, index) => (
              <CombinationLine key={index} row={row} />
            ))}
          </ul>
        </Section>
      )}
      {tradesIn > 0 && (
        <Section id="trades-in" title={t`Trades`}>
          <ul className="divide-y divide-line">
            {wyporiumGet.map((row, index) => (
              <li key={`w${index}`} className="flex flex-wrap items-center gap-x-3 py-1.5">
                <span className="text-xs text-faint">{t`Wyporium, hand in`}</span>
                <div className="min-w-0 flex-1">
                  <EntityLink kind="item" id={row[1]} />
                </div>
                {row[2] > 0 && (
                  <span className="text-xs text-faint">
                    {t`after`} <EntityName kind="quest" id={row[2]} />
                  </span>
                )}
              </li>
            ))}
            {elderGet.map((row, index) => (
              <li key={`e${index}`} className="flex flex-wrap items-center gap-x-3 py-1.5">
                <span className="text-xs text-faint">{t`Veggie Elder, give`}</span>
                <div className="min-w-0 flex-1">
                  <EntityLink kind="item" id={row[0]} trailing={<RowValue>×{row[2]}</RowValue>} />
                </div>
                <span className="text-xs text-faint">
                  <EntityName kind="location" id={row[3]} />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {hasUses ? <PartHeading>{t`What it is used for`}</PartHeading> : null}
      {usedIn.length > 0 && (
        <Section id="used-in" title={t`Combines into`}>
          <ul className="divide-y divide-line">
            {usedIn.map((row, index) => (
              <CombinationLine key={index} row={row} />
            ))}
          </ul>
        </Section>
      )}
      {crafting > 0 && (
        <Section id="crafting" title={t`Crafting`} count={crafting}>
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            {usage?.weapons && (
              <div>
                <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{t`Weapons`}</h3>
                <ShowMore
                  items={usage.weapons}
                  moreLabel={more}
                  render={([id, quantity, kind]) => (
                    <li key={`${id}-${kind}`}>
                      <EntityLink
                        kind="weapon"
                        id={id}
                        trailing={
                          <RowValue>
                            <span className="mr-2 text-faint">{kind === "create" ? t`Forge` : t`Upgrade`}</span>×
                            {quantity}
                          </RowValue>
                        }
                      />
                    </li>
                  )}
                />
              </div>
            )}
            {usage?.armor && (
              <div>
                <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{t`Armor`}</h3>
                <ShowMore
                  items={usage.armor}
                  moreLabel={more}
                  render={([id, quantity]) => (
                    <li key={id}>
                      <EntityLink kind="armor" id={id} trailing={<RowValue>×{quantity}</RowValue>} />
                    </li>
                  )}
                />
              </div>
            )}
            {usage?.decorations && (
              <div>
                <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{t`Decorations`}</h3>
                <ShowMore
                  items={usage.decorations}
                  moreLabel={more}
                  render={([id, quantity]) => (
                    <li key={id}>
                      <EntityLink kind="decoration" id={id} trailing={<RowValue>×{quantity}</RowValue>} />
                    </li>
                  )}
                />
              </div>
            )}
          </div>
        </Section>
      )}
      {tradesOut > 0 && (
        <Section title={t`Trade it for`}>
          <ul className="divide-y divide-line">
            {wyporiumGive.map((row, index) => (
              <li key={`w${index}`} className="flex items-center gap-x-3 py-1.5">
                <span className="text-xs text-faint">{t`Wyporium`}</span>
                <div className="min-w-0 flex-1">
                  <EntityLink kind="item" id={row[0]} />
                </div>
              </li>
            ))}
            {elderGive.map((row, index) => (
              <li key={`e${index}`} className="flex items-center gap-x-3 py-1.5">
                <span className="text-xs text-faint">{t`Veggie Elder`}</span>
                <div className="min-w-0 flex-1">
                  <EntityLink kind="item" id={row[1]} trailing={<RowValue>×{row[2]}</RowValue>} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {!hasSources && !hasUses && (
        <p className="border-t border-line pt-5 text-sm text-faint">{t`No source or use is recorded for this item.`}</p>
      )}
    </article>
  );
}

export default function ItemDetailPage() {
  const id = useRouteId();
  const items = useDataset("items");
  return (
    <RequireEntity entity={id === null ? undefined : byId(items).get(id)}>
      {(item) => <ItemDetail key={item.id} item={item} />}
    </RequireEntity>
  );
}
