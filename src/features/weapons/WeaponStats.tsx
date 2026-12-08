import { useLingui } from "@lingui/react/macro";
import type { Weapon } from "@/data/schema";
import { ElementTag } from "@/components/Badges";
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
