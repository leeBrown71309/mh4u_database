import type { ReactNode } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import type { Quest } from "@/data/schema";
import { entityHref } from "@/data/links";
import { Pill, QuestStars } from "@/components/Badges";
import { useLocaleText } from "@/i18n/useLocaleText";
import { QUEST_HUBS, useLabels } from "@/i18n/labels";

interface QuestRowProps {
  quest: Quest;
  /** Prefix the goal with the hub, for lists that mix hubs. */
  showHub?: boolean;
  trailing?: ReactNode;
}

/** One quest in a list: stars, name, goal on the second line, key/urgent flag. */
export function QuestRow({ quest, showHub = false, trailing }: QuestRowProps) {
  const { t } = useLingui();
  const { tr, isFallback } = useLocaleText();
  const label = useLabels();
  const goal = tr(quest.goal);
  return (
    <li>
      <Link to={entityHref("quest", quest.id)} className="group flex min-h-14 items-center gap-3 py-2 hover:text-accent">
        <span className="w-9 shrink-0">
          {quest.stars > 0 ? <QuestStars stars={quest.stars} /> : <span className="text-xs text-faint">·</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className={`truncate ${isFallback(quest.name) ? "italic" : ""}`}>{tr(quest.name)}</span>
            {quest.type === "Key" && <Pill tone="accent">{t`Key`}</Pill>}
            {quest.type === "Urgent" && <Pill tone="bad">{t`Urgent`}</Pill>}
          </span>
          <span className="block truncate text-xs text-faint">
            {showHub && <>{label(QUEST_HUBS, quest.hub)} · </>}
            {goal}
          </span>
        </span>
        {trailing}
      </Link>
    </li>
  );
}
