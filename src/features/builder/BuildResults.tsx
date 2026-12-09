import { useMemo } from "react";
import { Link } from "react-router";
import { Trans, useLingui } from "@lingui/react/macro";
import type { SkillTree } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { entityHref } from "@/data/links";
import { GameIcon } from "@/components/GameIcon";
import { ElementTag } from "@/components/Badges";
import { useLocaleText } from "@/i18n/useLocaleText";
import { ARMOR_SLOTS, useLabels } from "@/i18n/labels";
import { formatSigned } from "@/lib/format";
import {
  activeSkill,
  computeDefense,
  computeSkillTotals,
  GEAR_SLOTS,
  nextSkill,
  type GearSlot,
  type ResolvedPiece,
} from "./build";

/** Order of `DefenseSummary.resistances`. */
const RESISTANCE_ELEMENTS = ["Fire", "Water", "Thunder", "Ice", "Dragon"];

export const SLOT_ICONS: Record<GearSlot, string> = {
  weapon: "weapons/great-sword-1",
  head: "armor/head-1",
  body: "armor/body-1",
  arms: "armor/arms-1",
  waist: "armor/waist-1",
  legs: "armor/legs-1",
  talisman: "items/talisman-blue",
};

export interface TreeResult {
  tree: SkillTree;
  total: number;
  bySlot: Map<GearSlot, number>;
}

/** Trees with points in the build, the strongest first and penalties last. */
export function useTreeResults(pieces: ResolvedPiece[]): TreeResult[] {
  const trees = byId(useDataset("skills"));
  return useMemo(() => {
    const { total, bySlot } = computeSkillTotals(pieces);
    return [...total.entries()]
      .flatMap(([treeId, points]) => {
        const tree = trees.get(treeId);
        return tree ? [{ tree, total: points, bySlot: bySlot.get(treeId) ?? new Map() }] : [];
      })
      .sort((a, b) => b.total - a.total);
  }, [pieces, trees]);
}

function ActivatedSkills({ results }: { results: TreeResult[] }) {
  const { i18n } = useLingui();
  const { tr } = useLocaleText();
  const active = results.flatMap((result) => {
    const skill = activeSkill(result.tree, result.total);
    return skill ? [{ ...result, skill }] : [];
  });

  if (active.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-faint">
        <Trans>No skill is active yet. Skills turn on at 10 points in a skill tree.</Trans>
      </p>
    );
  }
  return (
    <ul className="divide-y divide-line">
      {active.map(({ tree, total, skill }) => (
        <li key={tree.id}>
          <Link to={entityHref("skill", tree.id)} className="flex items-center gap-3 py-2 hover:text-accent">
            <span className="min-w-0 flex-1">
              <span className={`block font-medium ${skill.points < 0 ? "text-bad" : "text-good"}`}>{tr(skill.name)}</span>
              {skill.description && <span className="block text-xs text-muted">{tr(skill.description)}</span>}
            </span>
            <span className="tabular shrink-0 font-mono text-sm text-faint">{formatSigned(total, i18n.locale)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Points per tree and per piece, as in the game's skill screen. */
function PointsTable({ results }: { results: TreeResult[] }) {
  const { t, i18n } = useLingui();
  const { tr } = useLocaleText();
  const label = useLabels();
  const slotNames: Record<GearSlot, string> = {
    weapon: t`Weapon`,
    head: label(ARMOR_SLOTS, "head"),
    body: label(ARMOR_SLOTS, "body"),
    arms: label(ARMOR_SLOTS, "arms"),
    waist: label(ARMOR_SLOTS, "waist"),
    legs: label(ARMOR_SLOTS, "legs"),
    talisman: t`Talisman`,
  };

  if (results.length === 0) return null;
  return (
    <table className="w-full table-fixed text-sm">
      <thead>
        <tr className="border-b border-line text-faint">
          <th scope="col" className="py-1.5 pr-1 text-left text-xs font-medium">
            <Trans>Skill tree</Trans>
          </th>
          {GEAR_SLOTS.map((slot) => (
            <th key={slot} scope="col" className="w-7 py-1.5" title={slotNames[slot]}>
              <span className="sr-only">{slotNames[slot]}</span>
              <GameIcon path={SLOT_ICONS[slot]} size={18} className="mx-auto opacity-70" />
            </th>
          ))}
          <th scope="col" className="w-10 py-1.5 text-right text-xs font-medium">
            <Trans>Total</Trans>
          </th>
        </tr>
      </thead>
      <tbody>
        {results.map(({ tree, total, bySlot }) => {
          const active = activeSkill(tree, total);
          const next = nextSkill(tree, total);
          return (
            <tr key={tree.id} className="border-b border-line align-top">
              <th scope="row" className="py-1.5 pr-1 text-left font-normal">
                <Link to={entityHref("skill", tree.id)} className="block truncate hover:text-accent">
                  {tr(tree.name)}
                </Link>
                {next && next.missing <= 10 && (
                  <span className="block text-[11px] leading-tight text-faint">
                    {t`${next.missing} more: ${tr(next.skill.name)}`}
                  </span>
                )}
              </th>
              {GEAR_SLOTS.map((slot) => {
                const value = bySlot.get(slot);
                return (
                  <td key={slot} className={`tabular py-1.5 text-center font-mono text-xs ${value && value < 0 ? "text-bad" : "text-muted"}`}>
                    {value ?? ""}
                  </td>
                );
              })}
              <td
                className={`tabular py-1.5 text-right font-mono font-semibold ${
                  active ? (active.points < 0 ? "text-bad" : "text-good") : "text-fg"
                }`}
              >
                {formatSigned(total, i18n.locale)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DefenseSummary({ pieces }: { pieces: ResolvedPiece[] }) {
  const { i18n } = useLingui();
  const defense = useMemo(() => computeDefense(pieces), [pieces]);
  return (
    <div className="space-y-3">
      <p className="flex items-baseline gap-2">
        <span className="text-sm text-muted">
          <Trans>Defense</Trans>
        </span>
        <span className="tabular font-mono text-lg font-semibold">{defense.base}</span>
        {defense.max > defense.base && (
          <span className="text-sm text-faint">
            <Trans>
              up to <span className="tabular font-mono">{defense.max}</span>
            </Trans>
          </span>
        )}
      </p>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
        {RESISTANCE_ELEMENTS.map((element, index) => {
          const value = defense.resistances[index] ?? 0;
          return (
            <li key={element} className="flex items-center justify-between gap-2 py-0.5">
              <ElementTag type={element} />
              <span className={`tabular font-mono text-sm ${value > 0 ? "text-good" : value < 0 ? "text-bad" : "text-faint"}`}>
                {formatSigned(value, i18n.locale)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BuildResults({ pieces, results }: { pieces: ResolvedPiece[]; results: TreeResult[] }) {
  return (
    <div className="space-y-7">
      <section aria-labelledby="active-skills">
        <h2 id="active-skills" className="mb-2 text-base font-semibold">
          <Trans>Activated skills</Trans>
        </h2>
        <ActivatedSkills results={results} />
      </section>
      {results.length > 0 && (
        <section aria-labelledby="skill-points">
          <h2 id="skill-points" className="mb-1 text-base font-semibold">
            <Trans>Skill points</Trans>
          </h2>
          <PointsTable results={results} />
        </section>
      )}
      <section aria-labelledby="defense">
        <h2 id="defense" className="mb-2 text-base font-semibold">
          <Trans>Defense and resistances</Trans>
        </h2>
        <DefenseSummary pieces={pieces} />
      </section>
    </div>
  );
}
