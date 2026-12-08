import { useLingui } from "@lingui/react/macro";
import type { Armor } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { PageHeader, Section, StatGrid } from "@/components/Page";
import { ElementTag, Pill, RarityBadge, Slots } from "@/components/Badges";
import { RequireEntity } from "@/components/Detail";
import { MaterialList } from "@/components/MaterialList";
import { SkillPointsList } from "@/components/SkillPointsList";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ARMOR_SLOTS, GENDERS, HUNTER_TYPES, useLabels } from "@/i18n/labels";
import { formatNumber, formatSigned } from "@/lib/format";
import { useDocumentTitle, useRecordVisit, useRouteId } from "@/lib/hooks";
import { armorIcon } from "./armor-utils";

/** Order of `Armor.resistances` in the data files. */
const RESISTANCE_ELEMENTS = ["Fire", "Water", "Thunder", "Ice", "Dragon"];

function ArmorDetail({ armor }: { armor: Armor }) {
  const { t, i18n } = useLingui();
  const { tr, other } = useLocaleText();
  const label = useLabels();
  useDocumentTitle(tr(armor.name));
  useRecordVisit("armor", armor.id);

  return (
    <article>
      <PageHeader
        title={tr(armor.name)}
        subtitle={other(armor.name)}
        icon={armorIcon(armor)}
        meta={
          <>
            <Pill>{label(ARMOR_SLOTS, armor.slot)}</Pill>
            <Pill>{label(HUNTER_TYPES, armor.hunter)}</Pill>
            {armor.gender !== "both" && <Pill>{label(GENDERS, armor.gender)}</Pill>}
            <RarityBadge rarity={armor.rarity} />
          </>
        }
      />
      <div className="mb-6">
        <StatGrid
          stats={[
            { label: t`Defense`, value: armor.defense },
            ...(armor.maxDefense ? [{ label: t`Max defense`, value: armor.maxDefense }] : []),
            { label: t`Slots`, value: <Slots count={armor.slots} /> },
            { label: t`Price`, value: `${formatNumber(armor.price, i18n.locale)} z` },
          ]}
        />
      </div>

      <Section title={t`Resistances`}>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-5">
          {RESISTANCE_ELEMENTS.map((element, index) => {
            const value = armor.resistances[index] ?? 0;
            return (
              <li key={element} className="flex items-center justify-between gap-2 py-1">
                <ElementTag type={element} />
                <span
                  className={`tabular font-mono text-sm ${value > 0 ? "text-good" : value < 0 ? "text-bad" : "text-faint"}`}
                >
                  {formatSigned(value, i18n.locale)}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>

      {armor.skills.length > 0 && (
        <Section title={t`Skills`}>
          <div className="max-w-xl">
            <SkillPointsList skills={armor.skills} />
          </div>
        </Section>
      )}
      {armor.materials.length > 0 && (
        <Section title={t`Materials`}>
          <div className="max-w-xl">
            <MaterialList materials={armor.materials} />
          </div>
        </Section>
      )}
    </article>
  );
}

export default function ArmorDetailPage() {
  const id = useRouteId();
  const armor = useDataset("armor");
  return (
    <RequireEntity entity={id === null ? undefined : byId(armor).get(id)}>
      {(piece) => <ArmorDetail key={piece.id} armor={piece} />}
    </RequireEntity>
  );
}
