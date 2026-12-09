import { useDeferredValue, useMemo } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import type { KinsectType, WeaponClass } from "@/data/schema";
import { useDataset } from "@/data/store";
import { weaponTrees, type WeaponTreeRow } from "@/data/selectors";
import { entityHref } from "@/data/links";
import { ListPage } from "@/components/Page";
import { SearchField, Toggle } from "@/components/Controls";
import { Select } from "@/components/Select";
import { EmptyState } from "@/components/States";
import { VirtualRows } from "@/components/VirtualRows";
import { GameIcon } from "@/components/GameIcon";
import { ELEMENT_ICON, RarityBadge, Slots } from "@/components/Badges";
import { SharpnessBar } from "@/components/SharpnessBar";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ELEMENTS, KINSECT_TYPES, WEAPON_CLASSES, useLabels } from "@/i18n/labels";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";
import { WEAPON_CLASS_ORDER, weaponIcon } from "./weapon-utils";
import { KinsectInfo, WeaponElements, formatAffinity } from "./WeaponStats";

const ROW_HEIGHT = 60;
/** Indentation per tree level, capped so deep trees stay readable on phones. */
const INDENT_PX = 14;
const MAX_INDENT_LEVEL = 8;
const KINSECT_FILTERS: KinsectType[] = ["Cutting", "Blunt"];
const ELEMENT_FILTERS = ["Fire", "Water", "Thunder", "Ice", "Dragon", "Poison", "Paralysis", "Sleep", "Blastblight"];

function WeaponRow({ row, showTree }: { row: WeaponTreeRow; showTree: boolean }) {
  const { i18n } = useLingui();
  const { tr } = useLocaleText();
  const { weapon, depth } = row;
  const indent = showTree ? Math.min(depth, MAX_INDENT_LEVEL) * INDENT_PX : 0;
  return (
    <Link
      to={entityHref("weapon", weapon.id)}
      className="flex h-full items-center gap-3 border-b border-line hover:text-accent"
      style={{ paddingLeft: indent }}
    >
      <GameIcon path={weaponIcon(weapon.class, weapon.rarity)} size={28} />
      <span className="min-w-0 flex-1">
        {/* The kinsect sits on the name line: the stats line below is often full on phones. */}
        <span className="flex items-center gap-2">
          <span className={`min-w-0 truncate ${weapon.final ? "font-medium" : ""}`}>{tr(weapon.name)}</span>
          {weapon.kinsect && <KinsectInfo kinsect={weapon.kinsect} compact />}
        </span>
        <span className="flex items-center gap-x-2.5 truncate text-xs text-muted">
          <span className="tabular font-mono text-fg">{weapon.attack}</span>
          <WeaponElements weapon={weapon} />
          {weapon.affinity.some((value) => value !== 0) && (
            <span className="tabular font-mono">{formatAffinity(weapon.affinity, i18n.locale)}</span>
          )}
          {weapon.slots > 0 && <Slots count={weapon.slots} />}
        </span>
      </span>
      {weapon.sharpness && (
        <span className="hidden sm:block">
          <SharpnessBar sharpness={weapon.sharpness} compact />
        </span>
      )}
      <span className="w-9 text-right">
        <RarityBadge rarity={weapon.rarity} />
      </span>
    </Link>
  );
}

export default function WeaponListPage() {
  const { t } = useLingui();
  const label = useLabels();
  const weapons = useDataset("weapons");
  const [weaponClass, setWeaponClass] = useUrlState<WeaponClass>("class", "Great Sword");
  const [element, setElement] = useUrlState("element", "all");
  const [kinsectParam, setKinsect] = useUrlState("kinsect", "all");
  const [finalOnly, setFinalOnly] = useUrlState<"" | "1">("final", "");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Weapons`);

  const rows = useMemo(() => weaponTrees(weapons).get(weaponClass) ?? [], [weapons, weaponClass]);
  // Only Insect Glaives carry a kinsect: a leftover filter from that class is ignored elsewhere.
  const isGlaive = weaponClass === "Insect Glaive";
  const kinsect = isGlaive ? kinsectParam : "all";
  const filtering = element !== "all" || kinsect !== "all" || finalOnly === "1" || deferredQuery.trim() !== "";
  const visible = useMemo(
    () =>
      rows.filter(
        ({ weapon }) =>
          (finalOnly !== "1" || weapon.final) &&
          (kinsect === "all" || weapon.kinsect?.type === kinsect) &&
          (element === "all" ||
            weapon.element?.[0] === element ||
            weapon.element2?.[0] === element ||
            weapon.awaken?.[0] === element) &&
          matchesQuery([weapon.name.en, weapon.name.fr], deferredQuery),
      ),
    [rows, finalOnly, kinsect, element, deferredQuery],
  );

  return (
    <ListPage
      title={t`Weapons`}
      count={visible.length}
      filters={
        <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <Select
            className="lg:w-60"
            label={t`Weapon type`}
            value={weaponClass}
            onChange={setWeaponClass}
            options={WEAPON_CLASS_ORDER.map((value) => ({
              value,
              label: label(WEAPON_CLASSES, value),
              icon: <GameIcon path={weaponIcon(value, 6)} size={22} />,
            }))}
          />
          <Select
            className="lg:w-48"
            label={t`Element`}
            value={element}
            onChange={setElement}
            options={[
              { value: "all", label: t`Any element` },
              ...ELEMENT_FILTERS.map((value) => ({
                value,
                label: label(ELEMENTS, value),
                icon: <GameIcon path={ELEMENT_ICON[value]} size={18} />,
              })),
            ]}
          />
          {isGlaive && (
            <Select
              className="lg:w-52"
              label={t`Kinsect`}
              value={kinsect}
              onChange={setKinsect}
              options={[
                { value: "all", label: t`Any kinsect` },
                ...KINSECT_FILTERS.map((value) => ({ value, label: label(KINSECT_TYPES, value) })),
              ]}
            />
          )}
          <div className="lg:w-56">
            <SearchField value={query} onChange={setQuery} placeholder={t`Filter by name`} />
          </div>
          <Toggle checked={finalOnly === "1"} onChange={(checked) => setFinalOnly(checked ? "1" : "")}>
            {t`Final upgrades only`}
          </Toggle>
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No weapon matches this filter.`} />
      ) : (
        <VirtualRows
          key={weaponClass}
          items={visible}
          rowHeight={ROW_HEIGHT}
          getKey={(row) => row.weapon.id}
          renderRow={(row) => <WeaponRow row={row} showTree={!filtering} />}
        />
      )}
    </ListPage>
  );
}
