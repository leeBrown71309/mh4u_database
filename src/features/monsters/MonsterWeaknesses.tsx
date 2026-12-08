import type { ReactNode } from "react";
import { useLingui } from "@lingui/react/macro";
import type { Weakness } from "@/data/schema";
import { ELEMENTS, WEAKNESS_STATES, useLabels } from "@/i18n/labels";
import { StarRating } from "@/components/Badges";
import { GameIcon } from "@/components/GameIcon";

/** Order of `Weakness.elements` in the data files, with the matching icon. */
const ELEMENT_KEYS = [
  { key: "Fire", icon: "ui/fire" },
  { key: "Water", icon: "ui/water" },
  { key: "Thunder", icon: "ui/thunder" },
  { key: "Ice", icon: "ui/ice" },
  { key: "Dragon", icon: "ui/dragon" },
  { key: "Poison", icon: "ui/poison" },
  { key: "Paralysis", icon: "ui/paralysis" },
  { key: "Sleep", icon: "ui/sleep" },
];

function useItemLabels(): string[] {
  const { t } = useLingui();
  // Order of `Weakness.items` in the data files.
  return [t`Pitfall Trap`, t`Shock Trap`, t`Flash Bomb`, t`Sonic Bomb`, t`Dung Bomb`, t`Meat`];
}

interface RatedProps {
  label: string;
  value: number;
  highlight?: boolean;
  icon?: ReactNode;
}

/**
 * One rated cell: label on top, 0 to 3 stars below. Zero is dimmed so useful values stand out.
 * With an icon, the label is hidden on phones: the element icons are recognisable on their own
 * and the names would not fit four to a row.
 */
function Rated({ label, value, highlight, icon }: RatedProps) {
  const { t } = useLingui();
  return (
    <li
      className={`flex flex-col gap-1 rounded-lg border px-2.5 py-2 ${
        highlight ? "border-accent/50 bg-accent-soft" : "border-line"
      } ${value === 0 ? "opacity-50" : ""}`}
    >
      <span className="flex items-center gap-1.5 text-[13px] leading-tight" title={label}>
        {icon}
        <span className={icon ? "truncate max-sm:sr-only" : ""}>{label}</span>
      </span>
      <StarRating value={value} max={3} label={t`${value} out of 3`} />
    </li>
  );
}

function WeaknessState({ weakness, showState }: { weakness: Weakness; showState: boolean }) {
  const label = useLabels();
  const items = useItemLabels();
  // The strongest elemental weakness is what players pick a weapon for: make it pop.
  const best = Math.max(...weakness.elements.slice(0, 5));
  return (
    <div className="space-y-2">
      {showState && <h3 className="text-sm font-medium text-muted">{label(WEAKNESS_STATES, weakness.state)}</h3>}
      <ul className="grid grid-cols-4 gap-1.5 xl:grid-cols-8">
        {ELEMENT_KEYS.map(({ key, icon }, index) => {
          const value = weakness.elements[index] ?? 0;
          return (
            <Rated
              key={key}
              label={label(ELEMENTS, key)}
              value={value}
              highlight={index < 5 && value === best && value > 0}
              icon={<GameIcon path={icon} size={16} />}
            />
          );
        })}
      </ul>
      <ul className="grid grid-cols-3 gap-1.5 xl:grid-cols-6">
        {items.map((name, index) => (
          <Rated key={name} label={name} value={weakness.items[index] ?? 0} />
        ))}
      </ul>
    </div>
  );
}

export function MonsterWeaknesses({ weaknesses }: { weaknesses: Weakness[] }) {
  return (
    <div className="space-y-6">
      {weaknesses.map((weakness) => (
        <WeaknessState key={weakness.state} weakness={weakness} showState={weaknesses.length > 1} />
      ))}
    </div>
  );
}
