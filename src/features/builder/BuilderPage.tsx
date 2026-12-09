import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowCounterClockwise, Check, ListMagnifyingGlass, ShareNetwork } from "@phosphor-icons/react";
import type { ArmorSlot } from "@/data/schema";
import { Segmented, ChipGroup } from "@/components/Controls";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ARMOR_SLOTS, HUNTER_TYPES, useLabels } from "@/i18n/labels";
import { useDocumentTitle, useUrlOverlay } from "@/lib/hooks";
import { armorIcon } from "@/features/armor/armor-utils";
import { isGunner, weaponIcon } from "@/features/weapons/weapon-utils";
import {
  activeSkill,
  ARMOR_SLOT_ORDER,
  hasBuildParams,
  MAX_SLOTS,
  pieceAt,
  usedSlots,
  withHunter,
  type Build,
  type GearSlot,
} from "./build";
import { useBuild, useSavedBuild, type BuildState } from "./use-build";
import { GearCard, TalismanEditor } from "./GearCard";
import { ArmorPicker, DecorationPicker, WeaponPicker } from "./Pickers";
import { BuildResults, SLOT_ICONS, useTreeResults } from "./BuildResults";
import { SkillChips } from "./SkillChips";

const PICK_PARAM = "pick";
const JEWEL_PREFIX = "jewel-";
const COPIED_FEEDBACK_MS = 2000;

function isArmorSlot(value: string | null): value is ArmorSlot {
  return ARMOR_SLOT_ORDER.includes(value as ArmorSlot);
}

/** Shares the build link with the system sheet on phones, or copies it to the clipboard. */
function ShareButton() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), COPIED_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("Could not share the build link.", error);
      setStatus("failed");
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      className="pressable inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line px-3 text-sm font-medium hover:border-faint"
    >
      {status === "copied" ? <Check size={16} className="text-good" /> : <ShareNetwork size={16} />}
      {status === "copied" ? <Trans>Link copied</Trans> : status === "failed" ? <Trans>Copy failed</Trans> : <Trans>Share</Trans>}
    </button>
  );
}

function GearList({ state, onPick }: { state: BuildState; onPick: (pick: string) => void }) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const label = useLabels();
  const { build, pieces, hunter, data, save } = state;

  const removeDecoration = (slot: GearSlot, index: number) => {
    const kept = pieceAt(pieces, slot).decorations.filter((_, position) => position !== index);
    save({ ...build, decorations: { ...build.decorations, [slot]: kept.map((decoration) => decoration.id) } });
  };

  const weaponPiece = pieceAt(pieces, "weapon");
  const talismanPiece = pieceAt(pieces, "talisman");
  const weapon = weaponPiece.weapon;

  return (
    <div className="space-y-3">
      {!weapon && (
        <Segmented
          label={t`Hunter type`}
          value={hunter}
          onChange={(next) => save(withHunter(build, next, data))}
          options={[
            { value: "blade", label: label(HUNTER_TYPES, "blade") },
            { value: "gunner", label: label(HUNTER_TYPES, "gunner") },
          ]}
        />
      )}
      <ul className="space-y-2">
        <GearCard
          slotLabel={weapon ? `${t`Weapon`} · ${label(HUNTER_TYPES, hunter)}` : t`Weapon`}
          piece={weaponPiece}
          placeholderIcon={SLOT_ICONS.weapon}
          item={weapon && { name: tr(weapon.name), icon: weaponIcon(weapon.class, weapon.rarity), rarity: weapon.rarity }}
          onChoose={() => onPick("weapon")}
          // Without a weapon the slots stay: "a 2-slot weapon" is how players often plan.
          onRemove={weapon && (() => save({ ...build, weaponId: null, weaponSlots: weapon.slots }))}
          onAddDecoration={() => onPick(`${JEWEL_PREFIX}weapon`)}
          onRemoveDecoration={(index) => removeDecoration("weapon", index)}
        >
          {weapon ? (
            <span className="text-xs text-muted">
              <Trans>Attack</Trans> <span className="tabular font-mono font-semibold text-fg">{weapon.attack}</span>
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="text-sm text-muted">
                <Trans>Or only its slots</Trans>
              </span>
              <ChipGroup
                label={t`Weapon slots`}
                value={String(build.weaponSlots)}
                onChange={(value) => save({ ...build, weaponSlots: Number(value) })}
                options={Array.from({ length: MAX_SLOTS + 1 }, (_, count) => ({
                  value: String(count),
                  label: String(count),
                }))}
              />
            </div>
          )}
        </GearCard>

        {ARMOR_SLOT_ORDER.map((slot) => {
          const piece = pieceAt(pieces, slot);
          const armor = piece.armor;
          return (
            <GearCard
              key={slot}
              slotLabel={label(ARMOR_SLOTS, slot)}
              piece={piece}
              placeholderIcon={SLOT_ICONS[slot]}
              item={armor && { name: tr(armor.name), icon: armorIcon(armor), rarity: armor.rarity }}
              onChoose={() => onPick(slot)}
              onRemove={
                armor &&
                (() => {
                  const remaining = { ...build.armor };
                  delete remaining[slot];
                  save({ ...build, armor: remaining });
                })
              }
              onAddDecoration={() => onPick(`${JEWEL_PREFIX}${slot}`)}
              onRemoveDecoration={(index) => removeDecoration(slot, index)}
            >
              {armor && armor.skills.length > 0 && <SkillChips skills={armor.skills} />}
            </GearCard>
          );
        })}

        <GearCard
          slotLabel={t`Talisman`}
          piece={talismanPiece}
          placeholderIcon={SLOT_ICONS.talisman}
          onAddDecoration={() => onPick(`${JEWEL_PREFIX}talisman`)}
          onRemoveDecoration={(index) => removeDecoration("talisman", index)}
        >
          <TalismanEditor talisman={build.talisman} onChange={(talisman) => save({ ...build, talisman })} />
        </GearCard>
      </ul>
    </div>
  );
}

/** The picker named by `?pick=`, if any. Choosing closes it and writes the new build at once. */
function ActivePicker({ state, pick, close }: { state: BuildState; pick: string | null; close: (next?: Build) => void }) {
  const { build, pieces, hunter, data } = state;
  const onClose = () => close();

  if (pick === "weapon") {
    return (
      <WeaponPicker
        hunter={hunter}
        current={pieceAt(pieces, "weapon").weapon}
        onClose={onClose}
        onPick={(weapon) =>
          close(withHunter({ ...build, weaponId: weapon.id }, isGunner(weapon.class) ? "gunner" : "blade", data))
        }
      />
    );
  }
  if (isArmorSlot(pick)) {
    return (
      <ArmorPicker
        slot={pick}
        hunter={hunter}
        currentId={build.armor[pick]}
        onClose={onClose}
        // Decorations of the previous piece stay when they still fit in the new one.
        onPick={(armor) => close({ ...build, armor: { ...build.armor, [pick]: armor.id } })}
      />
    );
  }
  if (pick?.startsWith(JEWEL_PREFIX)) {
    const piece = pieces.find((candidate) => candidate.slot === pick.slice(JEWEL_PREFIX.length));
    const freeSlots = piece ? piece.slots - usedSlots(piece.decorations) : 0;
    if (!piece || freeSlots <= 0) return null;
    return (
      <DecorationPicker
        freeSlots={freeSlots}
        onClose={onClose}
        onPick={(decoration) =>
          close({
            ...build,
            decorations: {
              ...build.decorations,
              [piece.slot]: [...piece.decorations.map((placed) => placed.id), decoration.id],
            },
          })
        }
      />
    );
  }
  return null;
}

export default function BuilderPage() {
  const { t } = useLingui();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  useDocumentTitle(t`Set builder`);
  useSavedBuild();
  const state = useBuild();
  const overlay = useUrlOverlay(PICK_PARAM);
  const results = useTreeResults(state.pieces);
  const [tab, setTab] = useState<"gear" | "skills">("gear");
  const activeCount = results.filter((result) => activeSkill(result.tree, result.total)).length;
  const isEmpty = !hasBuildParams(params);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="mr-auto text-2xl font-semibold tracking-tight md:text-3xl">
          <Trans>Set builder</Trans>
        </h1>
        <Link
          to="/set-search"
          className="pressable inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line px-3 text-sm font-medium hover:border-faint"
        >
          <ListMagnifyingGlass size={16} />
          <Trans>Find a set</Trans>
        </Link>
        {!isEmpty && (
          <>
            <ShareButton />
            <button
              type="button"
              // A new history entry: the back button brings the cleared build back.
              onClick={() => navigate({ search: "" }, { preventScrollReset: true })}
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line px-3 text-sm font-medium hover:border-faint"
            >
              <ArrowCounterClockwise size={16} />
              <Trans>New build</Trans>
            </button>
          </>
        )}
      </div>

      {/* Phones show one side at a time; the skills are one tap away instead of a long scroll down. */}
      <div className="mb-4 lg:hidden">
        <Segmented
          label={t`View`}
          value={tab}
          onChange={setTab}
          options={[
            { value: "gear", label: t`Gear` },
            { value: "skills", label: t`Skills`, count: activeCount },
          ]}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className={tab === "gear" ? "" : "hidden lg:block"}>
          <GearList state={state} onPick={overlay.open} />
        </div>
        {/* Stays in view while the gear list scrolls; scrolls on its own when taller than the screen. */}
        <div
          className={`${tab === "skills" ? "" : "hidden lg:block"} lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain`}
        >
          <BuildResults pieces={state.pieces} results={results} />
        </div>
      </div>

      <ActivePicker
        state={state}
        pick={overlay.value}
        close={(next) => overlay.close(next && state.updatesFor(next))}
      />
    </div>
  );
}
