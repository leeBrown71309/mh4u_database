import { Trans, useLingui } from "@lingui/react/macro";
import { Bug } from "@phosphor-icons/react";
import type { Weapon } from "@/data/schema";
import { ElementTag } from "@/components/Badges";
import { KINSECT_TYPES, KINSECT_TYPES_SHORT, useLabels } from "@/i18n/labels";
import { formatSigned } from "@/lib/format";

/** Element, second element and awaken element. Awaken values are dimmed: they need the Awaken skill. */
export function WeaponElements({ weapon }: { weapon: Weapon }) {
  const { t } = useLingui();
  if (!weapon.element && !weapon.awaken) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2.5">
      {weapon.element && <ElementTag type={weapon.element[0]} value={weapon.element[1]} />}
      {weapon.element2 && <ElementTag type={weapon.element2[0]} value={weapon.element2[1]} />}
      {weapon.awaken && (
        <span className="inline-flex items-center gap-1" title={t`Needs the Awaken skill`}>
          <span className="text-faint">(</span>
          <ElementTag type={weapon.awaken[0]} value={weapon.awaken[1]} muted />
          <span className="text-faint">)</span>
        </span>
      )}
    </span>
  );
}

/** "5%" or "-30% / +15%" for weapons whose affinity changes with the Frenzy virus. */
export function formatAffinity(affinity: number[], locale: string): string {
  return affinity.map((value) => `${formatSigned(value, locale)}%`).join(" / ");
}

/**
 * Kinsect an Insect Glaive carries and the levels it reaches: "Blunt kinsect · Lv 4-5", or in
 * compact form (list rows) a kinsect icon with "Blunt 4-5" and the full text as a tooltip.
 */
export function KinsectInfo({ kinsect, compact = false }: { kinsect: NonNullable<Weapon["kinsect"]>; compact?: boolean }) {
  const { t } = useLingui();
  const label = useLabels();
  const [lowest, highest] = kinsect.levels;
  const levels = lowest === highest ? String(lowest) : `${lowest}-${highest}`;
  const full = `${label(KINSECT_TYPES, kinsect.type)} · ${t`Lv ${levels}`}`;
  if (compact) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted" title={full} aria-label={full}>
        <Bug size={13} aria-hidden />
        <span aria-hidden>
          {label(KINSECT_TYPES_SHORT, kinsect.type)} <span className="tabular font-mono">{levels}</span>
        </span>
      </span>
    );
  }
  return (
    <span className="whitespace-nowrap">
      {label(KINSECT_TYPES, kinsect.type)} ·{" "}
      <Trans>
        Lv <span className="tabular font-mono">{levels}</span>
      </Trans>
    </span>
  );
}
