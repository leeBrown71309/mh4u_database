import { Star } from "@phosphor-icons/react";
import { useLingui } from "@lingui/react/macro";
import type { ReactNode } from "react";
import { GameIcon } from "./GameIcon";
import { ELEMENTS, useLabels } from "@/i18n/labels";

export function RarityBadge({ rarity }: { rarity: number }) {
  const { t } = useLingui();
  if (!rarity) return null;
  return (
    <span
      title={t`Rarity ${rarity}`}
      className="tabular inline-flex h-5 min-w-7 items-center justify-center rounded-full border px-1.5 font-mono text-[11px] font-semibold"
      style={{ color: `var(--rarity-${rarity})`, borderColor: `color-mix(in srgb, var(--rarity-${rarity}) 45%, transparent)` }}
    >
      R{rarity}
    </span>
  );
}

export function StarRating({ value, max, label }: { value: number; max?: number; label?: string }) {
  const { t } = useLingui();
  const total = max ?? value;
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label ?? t`${value} stars`}>
      {Array.from({ length: total }, (_, index) => (
        <Star
          key={index}
          size={12}
          weight={index < value ? "fill" : "regular"}
          className={index < value ? "text-accent" : "text-faint/50"}
        />
      ))}
    </span>
  );
}

export function QuestStars({ stars }: { stars: number }) {
  const { t } = useLingui();
  if (!stars) return null;
  return (
    <span
      title={t`${stars} stars`}
      className="tabular inline-flex h-5 items-center gap-0.5 rounded-full bg-accent-soft px-1.5 font-mono text-[11px] font-semibold text-accent"
    >
      {stars}
      <Star size={10} weight="fill" />
    </span>
  );
}

/** Game icon of each element and status, by data key. */
export const ELEMENT_ICON: Record<string, string> = {
  Fire: "ui/fire",
  Water: "ui/water",
  Thunder: "ui/thunder",
  Ice: "ui/ice",
  Dragon: "ui/dragon",
  Poison: "ui/poison",
  Paralysis: "ui/paralysis",
  Sleep: "ui/sleep",
  Blastblight: "ui/blastblight",
};

export function ElementTag({ type, value, muted }: { type: string; value?: number; muted?: boolean }) {
  const label = useLabels();
  return (
    <span className={`inline-flex items-center gap-1 ${muted ? "opacity-60" : ""}`}>
      <GameIcon path={ELEMENT_ICON[type]} size={16} />
      <span className="text-sm">{label(ELEMENTS, type)}</span>
      {value !== undefined && <span className="tabular font-mono text-sm font-medium">{value}</span>}
    </span>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" | "bad" }) {
  const tones = {
    neutral: "bg-surface-2 text-muted",
    accent: "bg-accent-soft text-accent",
    bad: "bg-bad/10 text-bad",
  };
  return (
    <span className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Decoration slots as three circles, filled for each available slot (the in-game notation). */
export function Slots({ count }: { count: number }) {
  const { t } = useLingui();
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={t`${count} slots`} title={t`${count} slots`}>
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className={`size-2 rounded-full border ${index < count ? "border-accent bg-accent" : "border-faint/60"}`}
        />
      ))}
    </span>
  );
}
