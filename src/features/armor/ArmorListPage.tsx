import { useDeferredValue, useMemo } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import type { Armor, ArmorSlot } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { entityHref } from "@/data/links";
import { ListPage } from "@/components/Page";
import { SearchField, Segmented } from "@/components/Controls";
import { Select } from "@/components/Select";
import { EmptyState } from "@/components/States";
import { VirtualRows } from "@/components/VirtualRows";
import { GameIcon } from "@/components/GameIcon";
import { RarityBadge, Slots } from "@/components/Badges";
import { useSkillSummary } from "@/components/SkillPointsList";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ARMOR_SLOTS, useLabels } from "@/i18n/labels";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";
import { armorIcon } from "./armor-utils";

const ROW_HEIGHT = 60;
const SLOTS: ArmorSlot[] = ["head", "body", "arms", "waist", "legs"];
const RARITIES = Array.from({ length: 10 }, (_, index) => String(index + 1));

function ArmorRow({ armor }: { armor: Armor }) {
  const { tr } = useLocaleText();
  const summarize = useSkillSummary();
  return (
    <Link to={entityHref("armor", armor.id)} className="flex h-full items-center gap-3 border-b border-line hover:text-accent">
      <GameIcon path={armorIcon(armor)} size={28} />
      <span className="min-w-0 flex-1">
        <span className="block truncate">{tr(armor.name)}</span>
        <span className="block truncate text-xs text-muted">{summarize(armor.skills)}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="tabular font-mono text-sm">{armor.defense}</span>
        <Slots count={armor.slots} />
      </span>
      <span className="w-9 text-right">
        <RarityBadge rarity={armor.rarity} />
      </span>
    </Link>
  );
}

export default function ArmorListPage() {
  const { t } = useLingui();
  const label = useLabels();
  const armor = useDataset("armor");
  const skills = useDataset("skills");
  const [slot, setSlot] = useUrlState("slot", "all");
  const [hunter, setHunter] = useUrlState("hunter", "all");
  const [rarity, setRarity] = useUrlState("rarity", "all");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Armor`);

  // The search also matches skill names, so "Attack" finds every piece that gives Attack points.
  const visible = useMemo(() => {
    const trees = byId(skills);
    return armor.filter((piece) => {
      if (slot !== "all" && piece.slot !== slot) return false;
      if (hunter !== "all" && piece.hunter !== hunter && piece.hunter !== "both") return false;
      if (rarity !== "all" && piece.rarity !== Number(rarity)) return false;
      const skillNames = piece.skills.flatMap(([treeId]) => {
        const name = trees.get(treeId)?.name;
        return name ? [name.en, name.fr] : [];
      });
      return matchesQuery([piece.name.en, piece.name.fr, ...skillNames], deferredQuery);
    });
  }, [armor, skills, slot, hunter, rarity, deferredQuery]);

  return (
    <ListPage
      title={t`Armor`}
      count={visible.length}
      filters={
        <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:items-center">
          <div className="col-span-2 lg:w-72">
            <SearchField value={query} onChange={setQuery} placeholder={t`Name or skill`} />
          </div>
          <Select
            className="lg:w-44"
            label={t`Slot`}
            value={slot}
            onChange={setSlot}
            options={[
              { value: "all", label: t`All slots` },
              ...SLOTS.map((value) => ({
                value,
                label: label(ARMOR_SLOTS, value),
                icon: <GameIcon path={`armor/${value}-6`} size={20} />,
              })),
            ]}
          />
          <Select
            className="lg:w-40"
            label={t`Rarity`}
            value={rarity}
            onChange={setRarity}
            options={[
              { value: "all", label: t`Any rarity` },
              ...RARITIES.map((value) => ({ value, label: t`Rarity ${value}` })),
            ]}
          />
          <div className="col-span-2 lg:col-span-1">
            <Segmented
              label={t`Hunter type`}
              value={hunter}
              onChange={setHunter}
              options={[
                { value: "all", label: t`All` },
                { value: "blade", label: t`Blademaster` },
                { value: "gunner", label: t`Gunner` },
              ]}
            />
          </div>
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No armor matches this filter.`} />
      ) : (
        <VirtualRows
          items={visible}
          rowHeight={ROW_HEIGHT}
          getKey={(piece) => piece.id}
          renderRow={(piece) => <ArmorRow armor={piece} />}
        />
      )}
    </ListPage>
  );
}
