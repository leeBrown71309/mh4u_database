import { useLingui } from "@lingui/react/macro";
import type { SkillPoints } from "@/data/schema";
import { useDataset } from "@/data/store";
import { indexByKind } from "@/data/selectors";
import { useLocaleText } from "@/i18n/useLocaleText";
import { formatSigned } from "@/lib/format";
import { EntityLink } from "./EntityLink";

/** Skill tree points of a piece of gear, negative points in red. */
export function SkillPointsList({ skills }: { skills: SkillPoints[] }) {
  const { i18n } = useLingui();
  return (
    <ul className="divide-y divide-line">
      {skills.map(([treeId, points]) => (
        <li key={treeId}>
          <EntityLink
            kind="skill"
            id={treeId}
            className="min-h-10"
            trailing={
              <span className={`tabular font-mono text-sm font-medium ${points < 0 ? "text-bad" : "text-good"}`}>
                {formatSigned(points, i18n.locale)}
              </span>
            }
          />
        </li>
      ))}
    </ul>
  );
}

/** One-line summary ("Attack +2, Guard -1") for list rows, where links would be too dense. */
export function useSkillSummary(): (skills: SkillPoints[]) => string {
  const { i18n } = useLingui();
  const { tr } = useLocaleText();
  const skillNames = indexByKind(useDataset("index")).get("skill");
  return (skills) =>
    skills
      .map(([treeId, points]) => `${tr(skillNames?.get(treeId)?.n)} ${formatSigned(points, i18n.locale)}`)
      .join(", ");
}
