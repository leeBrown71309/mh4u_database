import type { ReactNode } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import type { Weapon } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId, weaponChildren } from "@/data/selectors";
import { entityHref } from "@/data/links";
import { PageHeader, Section, StatGrid, type Stat } from "@/components/Page";
import { Pill, RarityBadge, Slots } from "@/components/Badges";
import { EntityLink } from "@/components/EntityLink";
import { RequireEntity, RowValue } from "@/components/Detail";
import { MaterialList } from "@/components/MaterialList";
import { GameIcon } from "@/components/GameIcon";
import { SharpnessBar } from "@/components/SharpnessBar";
import { useLocaleText } from "@/i18n/useLocaleText";
import { PHIALS, RELOAD_SPEEDS, WEAPON_CLASSES, useLabels } from "@/i18n/labels";
import { formatNumber } from "@/lib/format";
import { useDocumentTitle, useRecordVisit, useRouteId } from "@/lib/hooks";
import { HornNotes } from "@/features/village/HornNotes";
import { weaponIcon } from "./weapon-utils";
import { KinsectInfo, WeaponElements, formatAffinity } from "./WeaponStats";

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 border-b border-line py-1.5">
      <dt className="text-sm text-faint">{label}</dt>
      <dd className="text-right text-sm">{children}</dd>
    </div>
  );
}

/** Class-specific data: horn notes, shelling, phial, kinsect, bow charges, bowgun handling and ammo. */
function WeaponProperties({ weapon }: { weapon: Weapon }) {
  const { t } = useLingui();
  const label = useLabels();
  const isBow = weapon.class === "Bow";
  const properties: { label: string; value: ReactNode }[] = [];
  if (weapon.hornNotes) {
    properties.push({
      label: t`Notes`,
      value: (
        <Link to={`/horn?notes=${weapon.hornNotes}`} className="inline-flex items-center gap-2 hover:text-accent">
          <HornNotes notes={weapon.hornNotes} />
          <span className="text-xs text-faint underline underline-offset-4">{t`Melodies`}</span>
        </Link>
      ),
    });
  }
  if (weapon.shelling) properties.push({ label: t`Shelling`, value: weapon.shelling });
  if (weapon.phial) properties.push({ label: t`Phial`, value: label(PHIALS, weapon.phial) });
  if (weapon.kinsect) properties.push({ label: t`Kinsect`, value: <KinsectInfo kinsect={weapon.kinsect} /> });
  if (weapon.charges) properties.push({ label: t`Charge levels`, value: weapon.charges.join(" · ") });
  if (weapon.coatings) properties.push({ label: t`Coatings`, value: weapon.coatings.join(" · ") });
  if (weapon.recoil) properties.push({ label: isBow ? t`Arc shot` : t`Recoil`, value: weapon.recoil });
  if (weapon.reload) properties.push({ label: t`Reload`, value: label(RELOAD_SPEEDS, weapon.reload) });
  if (weapon.rapidFire) properties.push({ label: t`Rapid fire`, value: weapon.rapidFire });
  if (weapon.deviation) properties.push({ label: t`Deviation`, value: weapon.deviation });
  if (weapon.specialAmmo?.length) properties.push({ label: t`Special ammo`, value: weapon.specialAmmo.join(" · ") });
  if (properties.length === 0 && !weapon.ammo) return null;

  return (
    <Section title={t`Properties`}>
      {properties.length > 0 && (
        <dl className="max-w-xl">
          {properties.map((property) => (
            <Property key={property.label} label={property.label}>
              {property.value}
            </Property>
          ))}
        </dl>
      )}
      {weapon.ammo && weapon.ammo.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-medium tracking-wide text-faint uppercase">{t`Ammo`}</h3>
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
            {weapon.ammo.map((ammo) => (
              <li key={ammo.name} className="flex items-center justify-between border-b border-line py-1.5 text-sm">
                <span>
                  {ammo.name}
                  {ammo.marked && (
                    <span className="ml-0.5 text-accent" title={t`Marked with * in the source data`}>
                      *
                    </span>
                  )}
                </span>
                <span className="tabular font-mono text-muted">{ammo.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

/** Ancestors from the tree root down to this weapon, then its direct upgrades. */
function UpgradePath({ weapon }: { weapon: Weapon }) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const weapons = useDataset("weapons");
  const lookup = byId(weapons);
  const ancestors: Weapon[] = [];
  for (let parent = weapon.parent; parent !== null; ) {
    const entry = lookup.get(parent);
    if (!entry || ancestors.includes(entry)) break;
    ancestors.unshift(entry);
    parent = entry.parent;
  }
  const children = weaponChildren(weapons).get(weapon.id) ?? [];
  if (ancestors.length === 0 && children.length === 0) return null;

  const step = (entry: Weapon, current = false) => (
    <li key={entry.id} className="relative flex min-h-10 items-center gap-2.5 pl-5">
      <span
        aria-hidden
        className={`absolute left-[5px] size-2 rounded-full ${current ? "bg-accent" : "border border-faint bg-bg"}`}
      />
      <GameIcon path={weaponIcon(entry.class, entry.rarity)} size={24} />
      {current ? (
        <span className="font-semibold text-accent">{tr(entry.name)}</span>
      ) : (
        <Link to={entityHref("weapon", entry.id)} className="hover:text-accent">
          {tr(entry.name)}
        </Link>
      )}
      <span className="tabular ml-auto font-mono text-xs text-faint">{entry.attack}</span>
    </li>
  );

  return (
    <Section title={t`Upgrade path`}>
      <ol className="relative before:absolute before:top-3 before:bottom-3 before:left-[8.5px] before:w-px before:bg-line">
        {ancestors.map((entry) => step(entry))}
        {step(weapon, true)}
      </ol>
      {children.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{t`Upgrades into`}</h3>
          <ul className="divide-y divide-line">
            {children.map((child) => (
              <li key={child.id}>
                <EntityLink kind="weapon" id={child.id} trailing={<RowValue>{child.attack}</RowValue>} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

function WeaponDetail({ weapon }: { weapon: Weapon }) {
  const { t, i18n } = useLingui();
  const { tr, other } = useLocaleText();
  const label = useLabels();
  useDocumentTitle(tr(weapon.name));
  useRecordVisit("weapon", weapon.id);
  const money = (value: number) => `${formatNumber(value, i18n.locale)} z`;

  const stats: Stat[] = [
    { label: t`Attack`, value: weapon.attack },
    { label: t`Affinity`, value: formatAffinity(weapon.affinity, i18n.locale) },
    ...(weapon.element || weapon.awaken ? [{ label: t`Element`, value: <WeaponElements weapon={weapon} /> }] : []),
    { label: t`Slots`, value: <Slots count={weapon.slots} /> },
    ...(weapon.defense ? [{ label: t`Defense bonus`, value: `+${weapon.defense}` }] : []),
    ...(weapon.createCost ? [{ label: t`Forge cost`, value: money(weapon.createCost) }] : []),
    ...(weapon.upgradeCost ? [{ label: t`Upgrade cost`, value: money(weapon.upgradeCost) }] : []),
  ];

  return (
    <article>
      <PageHeader
        title={tr(weapon.name)}
        subtitle={other(weapon.name)}
        icon={weaponIcon(weapon.class, weapon.rarity)}
        meta={
          <>
            <Link to={`/weapons?class=${encodeURIComponent(weapon.class)}`}>
              <Pill>{label(WEAPON_CLASSES, weapon.class)}</Pill>
            </Link>
            <RarityBadge rarity={weapon.rarity} />
            {weapon.final && <Pill tone="accent">{t`Final upgrade`}</Pill>}
          </>
        }
      />
      <div className="mb-6 space-y-5">
        <StatGrid stats={stats} />
        {weapon.sharpness && <SharpnessBar sharpness={weapon.sharpness} />}
      </div>

      <WeaponProperties weapon={weapon} />

      {(weapon.create.length > 0 || weapon.improve.length > 0) && (
        <Section title={t`Materials`}>
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
            {weapon.create.length > 0 && (
              <div>
                <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{t`Forge`}</h3>
                <MaterialList materials={weapon.create} />
              </div>
            )}
            {weapon.improve.length > 0 && (
              <div>
                <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{t`Upgrade`}</h3>
                <MaterialList materials={weapon.improve} />
              </div>
            )}
          </div>
        </Section>
      )}

      <UpgradePath weapon={weapon} />
    </article>
  );
}

export default function WeaponDetailPage() {
  const id = useRouteId();
  const weapons = useDataset("weapons");
  return (
    <RequireEntity entity={id === null ? undefined : byId(weapons).get(id)}>
      {(weapon) => <WeaponDetail key={weapon.id} weapon={weapon} />}
    </RequireEntity>
  );
}
