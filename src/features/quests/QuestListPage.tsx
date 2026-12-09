import { useDeferredValue, useMemo } from "react";
import { useLingui } from "@lingui/react/macro";
import type { Quest, QuestHub } from "@/data/schema";
import { useDataset } from "@/data/store";
import { ListPage } from "@/components/Page";
import { ChipGroup, SearchField, Segmented, Toggle } from "@/components/Controls";
import { EmptyState } from "@/components/States";
import { QUEST_HUBS, useLabels } from "@/i18n/labels";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useSetUrlParams, useUrlState } from "@/lib/hooks";
import { QuestRow } from "./QuestRow";

const HUBS: QuestHub[] = ["Caravan", "Guild", "Event", "Arena"];
const DEFAULT_HUB: QuestHub = "Caravan";

/** Placeholder entries of the source database have no name in any language. */
function isListed(quest: Quest): boolean {
  return quest.name.en.trim() !== "";
}

function groupByStars(quests: Quest[]): [number, Quest[]][] {
  const groups = new Map<number, Quest[]>();
  for (const quest of quests) groups.set(quest.stars, [...(groups.get(quest.stars) ?? []), quest]);
  return [...groups.entries()].sort(([a], [b]) => a - b);
}

export default function QuestListPage() {
  const { t } = useLingui();
  const label = useLabels();
  const quests = useDataset("quests");
  const [hub] = useUrlState<QuestHub>("hub", DEFAULT_HUB);
  const setUrlParams = useSetUrlParams();
  const [stars, setStars] = useUrlState("stars", "all");
  const [keyOnly, setKeyOnly] = useUrlState<"" | "1">("key", "");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  const searching = deferredQuery.trim() !== "";
  useDocumentTitle(t`Quests`);

  const listed = useMemo(() => quests.filter(isListed), [quests]);
  const inHub = useMemo(() => listed.filter((quest) => quest.hub === hub), [listed, hub]);
  const starOptions = useMemo(() => [...new Set(inHub.map((quest) => quest.stars))].sort((a, b) => a - b), [inHub]);

  // A search looks in every hub at once: players often know the name but not where the quest lives.
  const visible = useMemo(() => {
    if (searching) {
      return listed.filter((quest) =>
        matchesQuery([quest.name.en, quest.name.fr, quest.goal.en, quest.goal.fr], deferredQuery),
      );
    }
    return inHub.filter(
      (quest) => (stars === "all" || quest.stars === Number(stars)) && (!keyOnly || quest.type !== "Normal"),
    );
  }, [searching, listed, inHub, deferredQuery, stars, keyOnly]);

  const groups = useMemo(() => groupByStars(visible), [visible]);

  return (
    <ListPage
      title={t`Quests`}
      count={visible.length}
      filters={
        <div className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="sm:w-72">
              <SearchField value={query} onChange={setQuery} placeholder={t`Name or goal, all hubs`} />
            </div>
            {!searching && (
              <Segmented
                label={t`Hub`}
                value={hub}
                // One navigation for both: the star levels of the previous hub may not exist in the new one.
                onChange={(next) => setUrlParams({ hub: next === DEFAULT_HUB ? null : next, stars: null })}
                options={HUBS.map((value) => ({
                  value,
                  label: label(QUEST_HUBS, value),
                }))}
              />
            )}
          </div>
          {!searching && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {starOptions.length > 1 && (
                <ChipGroup
                  label={t`Stars`}
                  value={stars}
                  onChange={setStars}
                  options={[
                    { value: "all", label: t`All` },
                    ...starOptions.map((value) => ({ value: String(value), label: `${value}★` })),
                  ]}
                />
              )}
              <Toggle checked={keyOnly === "1"} onChange={(checked) => setKeyOnly(checked ? "1" : "")}>
                {t`Key and urgent only`}
              </Toggle>
            </div>
          )}
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No quest matches this filter.`} />
      ) : searching ? (
        <ul className="divide-y divide-line">
          {visible.map((quest) => (
            <QuestRow key={quest.id} quest={quest} showHub />
          ))}
        </ul>
      ) : (
        groups.map(([starCount, group]) => (
          <section key={starCount} className="mb-6">
            {starOptions.length > 1 && stars === "all" && (
              <h2 className="tabular border-b border-line pb-1.5 font-mono text-sm font-semibold text-accent">
                {starCount}★
              </h2>
            )}
            <ul className="divide-y divide-line">
              {group.map((quest) => (
                <QuestRow key={quest.id} quest={quest} />
              ))}
            </ul>
          </section>
        ))
      )}
    </ListPage>
  );
}
