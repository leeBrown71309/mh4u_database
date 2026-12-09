import { useMemo, type ReactNode } from "react";
import { Combobox, type ComboboxOption } from "@/components/Combobox";
import { Trans, useLingui } from "@lingui/react/macro";
import { Minus, Plus, X } from "@phosphor-icons/react";
import { useDataset } from "@/data/store";
import { GameIcon } from "@/components/GameIcon";
import { ChipGroup } from "@/components/Controls";
import { RarityBadge, Slots } from "@/components/Badges";
import { useLocaleText } from "@/i18n/useLocaleText";
import { formatSigned } from "@/lib/format";
import {
  MAX_SLOTS,
  TALISMAN_MAX_POINTS,
  TALISMAN_MIN_POINTS,
  TALISMAN_SKILL_COUNT,
  TORSO_UP_TREE_ID,
  usedSlots,
  type ResolvedPiece,
  type Talisman,
} from "./build";

interface GearCardProps {
  slotLabel: string;
  piece: ResolvedPiece;
  /** Shown before anything is chosen */
  placeholderIcon: string;
  /** Equipped item, when there is one */
  item?: { name: string; icon?: string; rarity: number };
  /** The talisman is edited in place, it has nothing to choose */
  onChoose?: () => void;
  onRemove?: () => void;
  onAddDecoration: () => void;
  onRemoveDecoration: (index: number) => void;
  /** Points, stats or an editor under the header */
  children?: ReactNode;
}

const ICON_SIZE = 40;

/** One piece of the build: what is worn, what it gives, and the decorations set in it. */
export function GearCard({
  slotLabel,
  piece,
  placeholderIcon,
  item,
  onChoose,
  onRemove,
  onAddDecoration,
  onRemoveDecoration,
  children,
}: GearCardProps) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const freeSlots = piece.slots - usedSlots(piece.decorations);

  const header = (
    <>
      <span className="relative grid size-12 shrink-0 place-items-center rounded-lg bg-surface-2">
        <GameIcon path={item?.icon ?? placeholderIcon} size={ICON_SIZE} className={item ? "" : "opacity-35 grayscale"} />
      </span>
      {item || onChoose ? (
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-faint">{slotLabel}</span>
          <span className={`block truncate font-medium ${item ? "text-fg" : "text-muted"}`}>
            {item ? item.name : <Trans>Choose...</Trans>}
          </span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 truncate font-medium">{slotLabel}</span>
      )}
    </>
  );

  return (
    <li className="rounded-xl border border-line bg-surface">
      <div className="flex items-center gap-2 p-2.5">
        {onChoose ? (
          <button
            type="button"
            onClick={onChoose}
            className="pressable -m-1 flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left hover:bg-surface-2"
          >
            {header}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{header}</div>
        )}
        <span className="flex shrink-0 flex-col items-end gap-1">
          {item && <RarityBadge rarity={item.rarity} />}
          <Slots count={piece.slots} />
        </span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={t`Remove ${item?.name ?? slotLabel}`}
            className="pressable grid size-9 shrink-0 place-items-center rounded-lg text-faint hover:bg-surface-2 hover:text-fg"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {children && <div className="px-3 pb-2.5">{children}</div>}

      {piece.slots > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-2.5 py-2">
          {piece.decorations.map((decoration, index) => (
            <span
              key={`${decoration.id}-${index}`}
              className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-line bg-surface-2 pr-0.5 pl-1.5 text-[13px]"
            >
              <GameIcon path={decoration.icon} size={20} />
              <span className="truncate">{tr(decoration.name)}</span>
              <button
                type="button"
                onClick={() => onRemoveDecoration(index)}
                aria-label={t`Remove ${tr(decoration.name)}`}
                className="pressable grid size-7 shrink-0 place-items-center rounded-full text-faint hover:bg-surface-3 hover:text-fg"
              >
                <X size={12} />
              </button>
            </span>
          ))}
          {freeSlots > 0 && (
            <button
              type="button"
              onClick={onAddDecoration}
              className="pressable inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-faint/60 px-3 text-[13px] text-muted hover:border-accent hover:text-accent"
            >
              <Plus size={14} />
              {freeSlots === 1 ? <Trans>Decoration (1 slot)</Trans> : <Trans>Decoration ({freeSlots} slots)</Trans>}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ talisman */

function Stepper({
  value,
  onChange,
  disabled,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled: boolean;
  label: string;
}) {
  const { t, i18n } = useLingui();
  // A talisman skill is never worth 0 points: stepping over it goes straight to -1 or +1.
  const step = (direction: 1 | -1) => {
    const next = value + direction === 0 ? value + 2 * direction : value + direction;
    onChange(Math.min(TALISMAN_MAX_POINTS, Math.max(TALISMAN_MIN_POINTS, next)));
  };
  const buttonClass =
    "pressable grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-3 hover:text-fg disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center rounded-[10px] bg-surface-2">
      <button
        type="button"
        disabled={disabled || value <= TALISMAN_MIN_POINTS}
        onClick={() => step(-1)}
        aria-label={t`Fewer points`}
        className={buttonClass}
      >
        <Minus size={14} />
      </button>
      <span
        aria-live="polite"
        className={`tabular w-9 text-center font-mono text-sm font-semibold ${
          disabled ? "text-faint" : value < 0 ? "text-bad" : "text-good"
        }`}
      >
        {disabled ? "-" : formatSigned(value, i18n.locale)}
      </span>
      <button
        type="button"
        disabled={disabled || value >= TALISMAN_MAX_POINTS}
        onClick={() => step(1)}
        aria-label={t`More points`}
        className={buttonClass}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

/** Talismans are random drops: players type in the one they own (slots and up to two skills). */
export function TalismanEditor({ talisman, onChange }: { talisman: Talisman; onChange: (talisman: Talisman) => void }) {
  const { t } = useLingui();
  const { tr, other } = useLocaleText();
  const trees = useDataset("skills");
  // The other language is searched too: guides often name skills in English.
  const treeOptions = useMemo<ComboboxOption[]>(
    () =>
      trees
        .filter((tree) => tree.id !== TORSO_UP_TREE_ID)
        .map((tree) => ({ value: String(tree.id), label: tr(tree.name), hint: other(tree.name) }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [trees, tr, other],
  );

  const setSkill = (index: number, treeId: number | null, points: number) => {
    const skills = [...talisman.skills];
    if (treeId === null) skills.splice(index, 1);
    else skills[index] = [treeId, points];
    onChange({ ...talisman, skills });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-sm text-muted">
          <Trans>Slots</Trans>
        </span>
        <ChipGroup
          label={t`Talisman slots`}
          value={String(talisman.slots)}
          onChange={(value) => onChange({ ...talisman, slots: Number(value) })}
          options={Array.from({ length: MAX_SLOTS + 1 }, (_, count) => ({ value: String(count), label: String(count) }))}
        />
      </div>
      {Array.from({ length: TALISMAN_SKILL_COUNT }, (_, index) => {
        const skill = talisman.skills[index];
        // The second skill only makes sense once the first one is set.
        if (index > talisman.skills.length) return null;
        const label = index === 0 ? t`Skill 1` : t`Skill 2`;
        return (
          <div key={index} className="flex items-center gap-2">
            <Combobox
              label={label}
              placeholder={index === 0 ? t`Skill 1: type a name` : t`Skill 2: type a name`}
              value={skill ? String(skill[0]) : ""}
              onChange={(next) => setSkill(index, next ? Number(next) : null, skill?.[1] ?? 1)}
              className="min-w-0 flex-1"
              // A talisman never has the same skill twice.
              options={treeOptions.filter((option) => option.value !== String(talisman.skills[1 - index]?.[0]))}
            />
            <Stepper
              label={t`Points of ${label}`}
              value={skill?.[1] ?? 0}
              disabled={!skill}
              onChange={(points) => skill && setSkill(index, skill[0], points)}
            />
          </div>
        );
      })}
    </div>
  );
}
