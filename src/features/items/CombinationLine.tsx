import { useLingui } from "@lingui/react/macro";
import { Plus, ArrowRight } from "@phosphor-icons/react";
import type { CombinationRow } from "@/data/schema";
import { EntityLink } from "@/components/EntityLink";
import { RowValue } from "@/components/Detail";
import { formatPercent } from "@/lib/format";

/** "A + B -> result" laid out as a recipe, wrapping to two lines on phones. */
export function CombinationLine({ row }: { row: CombinationRow }) {
  const { i18n } = useLingui();
  const [result, first, second, min, max, percent] = row;
  const amount = min === max ? `×${min}` : `×${min}-${max}`;
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 py-2 md:grid-cols-[1fr_auto_1fr_auto_1.2fr_auto]">
      <div className="col-span-2 flex min-w-0 items-center gap-1.5 md:contents">
        <div className="min-w-0 flex-1">
          <EntityLink kind="item" id={first} iconSize={24} />
        </div>
        <Plus size={14} className="shrink-0 text-faint" />
        <div className="min-w-0 flex-1">
          <EntityLink kind="item" id={second} iconSize={24} />
        </div>
        <ArrowRight size={14} className="shrink-0 text-faint" />
      </div>
      <div className="min-w-0">
        <EntityLink kind="item" id={result} iconSize={24} className="font-medium" />
      </div>
      <RowValue>
        <span className="mr-2 text-faint">{amount}</span>
        {formatPercent(percent, i18n.locale)}
      </RowValue>
    </li>
  );
}
