import { useLingui } from "@lingui/react/macro";
import type { SkillPoints } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { useLocaleText } from "@/i18n/useLocaleText";
import { formatSigned } from "@/lib/format";
import { TORSO_UP_TREE_ID } from "./build";

/** Skill points of a piece or a decoration on one line: "Attack +2  Defense -1". */
export function SkillChips({ skills }: { skills: SkillPoints[] }) {
  const { i18n } = useLingui();
  const { tr } = useLocaleText();
  const trees = byId(useDataset("skills"));
  if (skills.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-muted">
      {skills.map(([treeId, points]) =>
        treeId === TORSO_UP_TREE_ID ? (
          // Its "+1" means nothing to players: the name says what it does.
          <span key={treeId} className="font-medium text-accent">
            {tr(trees.get(treeId)?.name)}
          </span>
        ) : (
          <span key={treeId} className="whitespace-nowrap">
            {tr(trees.get(treeId)?.name)}{" "}
            <span className={`tabular font-mono font-semibold ${points < 0 ? "text-bad" : "text-good"}`}>
              {formatSigned(points, i18n.locale)}
            </span>
          </span>
        ),
      )}
    </span>
  );
}
