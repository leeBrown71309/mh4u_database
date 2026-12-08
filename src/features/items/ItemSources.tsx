import { useLingui } from "@lingui/react/macro";
import type { DropRow, GatheringRow, LocaleText, QuestRewardRow } from "@/data/schema";
import { EntityLink } from "@/components/EntityLink";
import { RankTabs, ranksOf, useRank } from "@/components/RankTabs";
import { RowValue, ShowMore } from "@/components/Detail";
import { useLocaleText } from "@/i18n/useLocaleText";
import { GATHER_SITES, REWARD_SLOTS, useAreaLabel, useLabels } from "@/i18n/labels";
import { formatPercent } from "@/lib/format";

/** Rows of one rank, best odds first. */
function rowsOfRank<T extends { 2: string }>(rows: T[], rank: string | undefined, percent: (row: T) => number): T[] {
  return rows.filter((row) => row[2] === rank).sort((a, b) => percent(b) - percent(a));
}

export function MonsterDrops({ rows, conditions }: { rows: DropRow[]; conditions: LocaleText[] }) {
  const { t, i18n } = useLingui();
  const { tr } = useLocaleText();
  const ranks = ranksOf(rows);
  const [rank, setRank] = useRank(ranks);
  const visible = rowsOfRank(rows, rank, (row) => row[5]);
  return (
    <>
      <div className="mb-3">
        <RankTabs ranks={ranks} value={rank} onChange={setRank} />
      </div>
      <ShowMore
        key={rank}
        items={visible}
        moreLabel={(hidden) => t`Show ${hidden} more`}
        render={(row, index) => (
          <li key={index}>
            <EntityLink
              kind="monster"
              id={row[0]}
              iconSize={32}
              className="min-h-12"
              trailing={
                <span className="flex shrink-0 flex-col items-end">
                  <RowValue>{formatPercent(row[5], i18n.locale)}</RowValue>
                  <span className="text-xs text-faint">
                    {tr(conditions[row[3]])}
                    {row[4] > 1 && ` ×${row[4]}`}
                  </span>
                </span>
              }
            />
          </li>
        )}
      />
    </>
  );
}

export function Gathering({ rows }: { rows: GatheringRow[] }) {
  const { t, i18n } = useLingui();
  const label = useLabels();
  const area = useAreaLabel();
  const ranks = ranksOf(rows);
  const [rank, setRank] = useRank(ranks);
  const visible = rowsOfRank(rows, rank, (row) => row[6]);
  return (
    <>
      <div className="mb-3">
        <RankTabs ranks={ranks} value={rank} onChange={setRank} />
      </div>
      <ShowMore
        key={rank}
        items={visible}
        moreLabel={(hidden) => t`Show ${hidden} more`}
        render={(row, index) => (
          <li key={index}>
            <EntityLink
              kind="location"
              id={row[1]}
              iconSize={32}
              className="min-h-12"
              trailing={
                <span className="flex shrink-0 flex-col items-end">
                  <RowValue>{formatPercent(row[6], i18n.locale)}</RowValue>
                  <span className="text-xs text-faint">
                    {area(row[3])} · {label(GATHER_SITES, row[4])}
                    {row[5] > 1 && ` ×${row[5]}`}
                  </span>
                </span>
              }
            />
          </li>
        )}
      />
    </>
  );
}

export function QuestRewards({ rows }: { rows: QuestRewardRow[] }) {
  const { t, i18n } = useLingui();
  const label = useLabels();
  const sorted = [...rows].sort((a, b) => b[3] - a[3]);
  return (
    <ShowMore
      items={sorted}
      moreLabel={(hidden) => t`Show ${hidden} more`}
      render={(row, index) => (
        <li key={index}>
          <EntityLink
            kind="quest"
            id={row[0]}
            className="min-h-12"
            trailing={
              <span className="flex shrink-0 flex-col items-end">
                <RowValue>{formatPercent(row[3], i18n.locale)}</RowValue>
                <span className="text-xs text-faint">
                  {label(REWARD_SLOTS, row[2])}
                  {row[4] > 1 && ` ×${row[4]}`}
                </span>
              </span>
            }
          />
        </li>
      )}
    />
  );
}
