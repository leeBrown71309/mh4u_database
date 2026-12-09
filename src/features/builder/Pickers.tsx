import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import type { Armor, ArmorSlot, Decoration, SkillPoints, SkillTree, Weapon, WeaponClass } from "@/data/schema";
import { useDataset } from "@/data/store";
import { Segmented } from "@/components/Controls";
import { Select } from "@/components/Select";
import { GameIcon } from "@/components/GameIcon";
import { ElementTag, RarityBadge, Slots } from "@/components/Badges";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ARMOR_SLOTS, WEAPON_CLASSES, useLabels } from "@/i18n/labels";
import { matchesQuery } from "@/lib/search";
import { armorIcon } from "@/features/armor/armor-utils";
import { isGunner, WEAPON_CLASS_ORDER, weaponIcon } from "@/features/weapons/weapon-utils";
import { PickerRow, PickerSheet } from "./PickerSheet";
import { SkillChips } from "./SkillChips";
import type { BuildHunter } from "./build";

/** Rows rendered at first: enough to scroll, few enough to open instantly on a phone. */
const PAGE_SIZE = 60;

/** Trees whose name matches the query: their points then decide the order of the list. */
function useMatchedTrees(query: string): Set<number> {
  const trees = useDataset("skills");
  return useMemo(() => {
    if (!query.trim()) return new Set<number>();
    return new Set(
      trees.filter((tree: SkillTree) => matchesQuery([tree.name.en, tree.name.fr], query)).map((tree) => tree.id),
    );
  }, [trees, query]);
}

function useSkillNames(): (skills: SkillPoints[]) => (string | undefined)[] {
  const trees = useDataset("skills");
  return useMemo(() => {
    const names = new Map(trees.map((tree) => [tree.id, tree.name]));
    return (skills) => skills.flatMap(([id]) => [names.get(id)?.en, names.get(id)?.fr]);
  }, [trees]);
}

function pointsIn(skills: SkillPoints[], trees: Set<number>): number {
  return skills.reduce((total, [id, points]) => total + (trees.has(id) ? points : 0), 0);
}

/**
 * Searching "attack" finds the pieces named after it and those that give Attack points, the
 * best givers first: that is what a player looks for when completing a skill.
 */
function useGearSearch<T extends { name: { en: string; fr?: string }; skills: SkillPoints[] }>(
  gear: T[],
  query: string,
  baseOrder: (a: T, b: T) => number,
): T[] {
  const matchedTrees = useMatchedTrees(query);
  const skillNames = useSkillNames();
  return useMemo(() => {
    const found = gear.filter((piece) =>
      matchesQuery([piece.name.en, piece.name.fr, ...skillNames(piece.skills)], query),
    );
    return found.sort(
      (a, b) => pointsIn(b.skills, matchedTrees) - pointsIn(a.skills, matchedTrees) || baseOrder(a, b),
    );
  }, [gear, query, matchedTrees, skillNames, baseOrder]);
}

function LimitedList<T>({ items, render }: { items: T[]; render: (item: T) => ReactNode }) {
  const { t } = useLingui();
  const [shown, setShown] = useState(PAGE_SIZE);
  const more = Math.min(items.length - shown, PAGE_SIZE * 2);
  if (items.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-faint">
        <Trans>Nothing matches this search.</Trans>
      </p>
    );
  }
  return (
    <>
      <ul className="py-2">{items.slice(0, shown).map(render)}</ul>
      {items.length > shown && (
        <button
          type="button"
          onClick={() => setShown((count) => count + PAGE_SIZE * 2)}
          className="pressable mb-4 h-10 w-full rounded-[10px] border border-line text-sm text-muted hover:border-faint hover:text-fg"
        >
          {t`Show ${more} more`}
        </button>
      )}
    </>
  );
}

/**
 * Rarity filter: players look for gear of their progress (rarity 5 to 6 in high rank, and so on).
 * Only rarities present in the list are offered; one that disappears (another weapon type) falls
 * back to "all" instead of showing an empty list.
 */
function useRarityFilter<T extends { rarity: number }>(items: T[]): { filtered: T[]; control: ReactNode } {
  const { t } = useLingui();
  const [rarity, setRarity] = useState("all");
  const counts = useMemo(() => {
    const byRarity = new Map<number, number>();
    for (const item of items) byRarity.set(item.rarity, (byRarity.get(item.rarity) ?? 0) + 1);
    return [...byRarity.entries()].sort(([a], [b]) => a - b);
  }, [items]);
  const effective = counts.some(([value]) => String(value) === rarity) ? rarity : "all";
  const filtered = useMemo(
    () => (effective === "all" ? items : items.filter((item) => String(item.rarity) === effective)),
    [items, effective],
  );
  const control = (
    <Select
      label={t`Rarity`}
      value={effective}
      onChange={setRarity}
      className="min-w-0 flex-1 sm:w-48 sm:flex-none"
      options={[
        { value: "all", label: t`All rarities`, count: items.length },
        ...counts.map(([value, count]) => ({
          value: String(value),
          label: t`Rarity ${value}`,
          count,
          icon: <span className="size-2.5 rounded-full" style={{ background: `var(--rarity-${value})` }} />,
        })),
      ]}
    />
  );
  return { filtered, control };
}

function ItemName({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] leading-snug text-fg">{name}</span>
      {children && <span className="mt-0.5 block">{children}</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ armor */

type GenderFilter = "all" | "male" | "female";

const byRarityThenDefense = (a: Armor, b: Armor) => b.rarity - a.rarity || b.defense - a.defense;

export function ArmorPicker({
  slot,
  hunter,
  currentId,
  onPick,
  onClose,
}: {
  slot: ArmorSlot;
  hunter: BuildHunter;
  currentId?: number;
  onPick: (armor: Armor) => void;
  onClose: () => void;
}) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const label = useLabels();
  const armor = useDataset("armor");
  const [query, setQuery] = useState("");
  const [gender, setGender] = useState<GenderFilter>("all");
  const deferredQuery = useDeferredValue(query);

  const wearable = useMemo(
    () =>
      armor.filter(
        (piece) =>
          piece.slot === slot &&
          (piece.hunter === "both" || piece.hunter === hunter) &&
          (gender === "all" || piece.gender === "both" || piece.gender === gender),
      ),
    [armor, slot, hunter, gender],
  );
  const rarity = useRarityFilter(wearable);
  const results = useGearSearch(rarity.filtered, deferredQuery, byRarityThenDefense);

  return (
    <PickerSheet
      title={t`Choose: ${label(ARMOR_SLOTS, slot)}`}
      query={query}
      onQueryChange={setQuery}
      searchPlaceholder={t`Name or skill`}
      onClose={onClose}
      filters={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Segmented
            label={t`Gender`}
            value={gender}
            onChange={setGender}
            options={[
              { value: "all", label: t`All` },
              { value: "male", label: t`Male` },
              { value: "female", label: t`Female` },
            ]}
          />
          {rarity.control}
        </div>
      }
    >
      <LimitedList
        items={results}
        render={(piece) => (
          <PickerRow key={piece.id} selected={piece.id === currentId} onSelect={() => onPick(piece)}>
            <GameIcon path={armorIcon(piece)} size={36} />
            <ItemName name={tr(piece.name)}>
              <SkillChips skills={piece.skills} />
            </ItemName>
            <span className="flex shrink-0 flex-col items-end gap-1">
              <RarityBadge rarity={piece.rarity} />
              <Slots count={piece.slots} />
            </span>
          </PickerRow>
        )}
      />
    </PickerSheet>
  );
}

/* ------------------------------------------------------------------ weapon */

const byRarityThenAttack = (a: Weapon, b: Weapon) => b.rarity - a.rarity || b.attack - a.attack;

export function WeaponPicker({
  hunter,
  current,
  onPick,
  onClose,
}: {
  hunter: BuildHunter;
  current?: Weapon;
  onPick: (weapon: Weapon) => void;
  onClose: () => void;
}) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const label = useLabels();
  const weapons = useDataset("weapons");
  const [query, setQuery] = useState("");
  const [weaponClass, setWeaponClass] = useState<WeaponClass>(
    current?.class ?? WEAPON_CLASS_ORDER.find((value) => isGunner(value) === (hunter === "gunner")) ?? "Great Sword",
  );
  const deferredQuery = useDeferredValue(query);

  const ofClass = useMemo(() => weapons.filter((weapon) => weapon.class === weaponClass), [weapons, weaponClass]);
  const rarity = useRarityFilter(ofClass);
  const results = useMemo(
    () =>
      rarity.filtered
        .filter((weapon) => matchesQuery([weapon.name.en, weapon.name.fr], deferredQuery))
        .sort(byRarityThenAttack),
    [rarity.filtered, deferredQuery],
  );

  return (
    <PickerSheet
      title={t`Choose a weapon`}
      query={query}
      onQueryChange={setQuery}
      searchPlaceholder={t`Weapon name`}
      onClose={onClose}
      filters={
        <div className="flex gap-2">
          <Select
            label={t`Weapon type`}
            value={weaponClass}
            onChange={setWeaponClass}
            className="min-w-0 flex-1 sm:w-64 sm:flex-none"
            options={WEAPON_CLASS_ORDER.map((value) => ({
              value,
              label: label(WEAPON_CLASSES, value),
              icon: <GameIcon path={weaponIcon(value, 1)} size={20} />,
            }))}
          />
          {rarity.control}
        </div>
      }
    >
      <LimitedList
        items={results}
        render={(weapon) => (
          <PickerRow key={weapon.id} selected={weapon.id === current?.id} onSelect={() => onPick(weapon)}>
            <GameIcon path={weaponIcon(weapon.class, weapon.rarity)} size={36} />
            <ItemName name={tr(weapon.name)}>
              <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                <span>
                  <Trans>Attack</Trans> <span className="tabular font-mono font-semibold text-fg">{weapon.attack}</span>
                </span>
                {weapon.element && <ElementTag type={weapon.element[0]} value={weapon.element[1]} />}
              </span>
            </ItemName>
            <span className="flex shrink-0 flex-col items-end gap-1">
              <RarityBadge rarity={weapon.rarity} />
              <Slots count={weapon.slots} />
            </span>
          </PickerRow>
        )}
      />
    </PickerSheet>
  );
}

/* ------------------------------------------------------------------ decorations */

export function DecorationPicker({
  freeSlots,
  onPick,
  onClose,
}: {
  freeSlots: number;
  onPick: (decoration: Decoration) => void;
  onClose: () => void;
}) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const decorations = useDataset("decorations");
  const trees = useDataset("skills");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  // Jewels of the same skill side by side, smallest first, as they are read in the game list.
  const byMainSkill = useMemo(() => {
    const names = new Map(trees.map((tree) => [tree.id, tr(tree.name)]));
    const mainSkill = (decoration: Decoration) => names.get(decoration.skills[0]?.[0] ?? -1) ?? "";
    return (a: Decoration, b: Decoration) => mainSkill(a).localeCompare(mainSkill(b)) || a.slots - b.slots;
  }, [trees, tr]);

  const fitting = useMemo(() => decorations.filter((decoration) => decoration.slots <= freeSlots), [decorations, freeSlots]);
  const results = useGearSearch(fitting, deferredQuery, byMainSkill);

  return (
    <PickerSheet
      title={t`Add a decoration`}
      query={query}
      onQueryChange={setQuery}
      searchPlaceholder={t`Name or skill`}
      onClose={onClose}
      filters={
        <p className="text-xs text-faint">
          {freeSlots === 1 ? (
            <Trans>1 free slot: only 1-slot decorations fit.</Trans>
          ) : (
            <Trans>{freeSlots} free slots</Trans>
          )}
        </p>
      }
    >
      <LimitedList
        items={results}
        render={(decoration) => (
          <PickerRow key={decoration.id} onSelect={() => onPick(decoration)}>
            <GameIcon path={decoration.icon} size={32} />
            <ItemName name={tr(decoration.name)}>
              <SkillChips skills={decoration.skills} />
            </ItemName>
            <Slots count={decoration.slots} />
          </PickerRow>
        )}
      />
    </PickerSheet>
  );
}
