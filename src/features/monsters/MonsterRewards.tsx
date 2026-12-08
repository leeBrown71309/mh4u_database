import { useMemo } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import type { DropRow, LocaleText } from "@/data/schema";
import { EntityLink } from "@/components/EntityLink";
import { RankTabs, ranksOf, useRank } from "@/components/RankTabs";
import { RowValue } from "@/components/Detail";
import { useLocaleText } from "@/i18n/useLocaleText";
import { formatPercent } from "@/lib/format";

interface RewardGroup {
  condition: number;
  rows: DropRow[];
}

/** Groups one rank's drops by condition (carve, break, capture...), best odds first inside a group. */
function groupByCondition(rows: DropRow[]): RewardGroup[] {
  const groups = new Map<number, DropRow[]>();
  for (const row of rows) groups.set(row[3], [...(groups.get(row[3]) ?? []), row]);
  return [...groups.entries()].map(([condition, groupRows]) => ({
    condition,
    rows: [...groupRows].sort((a, b) => b[5] - a[5]),
  }));
}

export function MonsterRewards({ rows, conditions }: { rows: DropRow[]; conditions: LocaleText[] }) {
  const { i18n } = useLingui();
  const { tr } = useLocaleText();
  const ranks = ranksOf(rows);
  const [rank, setRank] = useRank(ranks);
  const groups = useMemo(() => groupByCondition(rows.filter((row) => row[2] === rank)), [rows, rank]);

  return (
    <div>
      <div className="mb-4">
        <RankTabs ranks={ranks} value={rank} onChange={setRank} />
      </div>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        {groups.map((group) => (
          <div key={group.condition}>
            <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">
              {tr(conditions[group.condition])}
            </h3>
            <ul className="divide-y divide-line">
              {group.rows.map((row) => (
                <li key={`${row[1]}-${row[4]}`}>
                  <EntityLink
                    kind="item"
                    id={row[1]}
                    iconSize={24}
                    className="min-h-10"
                    trailing={
                      <RowValue>
                        {row[4] > 1 && <span className="mr-2 text-faint">×{row[4]}</span>}
                        {formatPercent(row[5], i18n.locale)}
                      </RowValue>
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {groups.length === 0 && (
        <p className="text-sm text-faint">
          <Trans>No reward recorded for this rank.</Trans>
        </p>
      )}
    </div>
  );
}
