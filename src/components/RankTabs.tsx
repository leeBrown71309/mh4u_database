import { useState } from "react";
import { useLingui } from "@lingui/react/macro";
import type { Rank } from "@/data/schema";
import { RANKS, useLabels } from "@/i18n/labels";
import { Segmented } from "./Controls";

const RANK_ORDER: Rank[] = ["LR", "HR", "G"];

/** Ranks present in a set of rows, in game order. */
export function ranksOf(rows: readonly { readonly 2: Rank }[]): Rank[] {
  const present = new Set(rows.map((row) => row[2]));
  return RANK_ORDER.filter((rank) => present.has(rank));
}

/**
 * Rank selector state. Defaults to the highest rank available: late-game players look up
 * G-rank data far more often, and low rank is one tap away.
 */
export function useRank(available: Rank[]): [Rank | undefined, (rank: Rank) => void] {
  const [chosen, setChosen] = useState<Rank | undefined>();
  const rank = chosen && available.includes(chosen) ? chosen : available[available.length - 1];
  return [rank, setChosen];
}

export function RankTabs({ ranks, value, onChange }: { ranks: Rank[]; value: Rank | undefined; onChange: (rank: Rank) => void }) {
  const { t } = useLingui();
  const label = useLabels();
  if (ranks.length < 2 || !value) return null;
  return (
    <Segmented
      label={t`Rank`}
      value={value}
      onChange={onChange}
      options={ranks.map((rank) => ({ value: rank, label: label(RANKS, rank) }))}
    />
  );
}
