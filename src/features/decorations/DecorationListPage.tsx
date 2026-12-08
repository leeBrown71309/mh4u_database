import { useDeferredValue, useMemo } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import type { Decoration } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { entityHref } from "@/data/links";
import { ListPage } from "@/components/Page";
import { ChipGroup, SearchField } from "@/components/Controls";
import { EmptyState } from "@/components/States";
import { GameIcon } from "@/components/GameIcon";
import { RarityBadge, Slots } from "@/components/Badges";
import { useSkillSummary } from "@/components/SkillPointsList";
import { useLocaleText } from "@/i18n/useLocaleText";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";

function DecorationRow({ decoration }: { decoration: Decoration }) {
  const { tr } = useLocaleText();
  const summarize = useSkillSummary();
  return (
    <li>
      <Link
        to={entityHref("decoration", decoration.id)}
        className="flex min-h-14 items-center gap-3 border-b border-line py-1.5 hover:text-accent"
      >
        <GameIcon path={decoration.icon} size={28} />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{tr(decoration.name)}</span>
          <span className="block truncate text-xs text-muted">{summarize(decoration.skills)}</span>
        </span>
        <Slots count={decoration.slots} />
        <span className="w-9 text-right">
          <RarityBadge rarity={decoration.rarity} />
        </span>
      </Link>
    </li>
  );
}

export default function DecorationListPage() {
  const { t } = useLingui();
  const decorations = useDataset("decorations");
  const skills = useDataset("skills");
  const [slots, setSlots] = useUrlState("slots", "all");
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Decorations`);

  const visible = useMemo(() => {
    const trees = byId(skills);
    return decorations.filter((decoration) => {
      if (slots !== "all" && decoration.slots !== Number(slots)) return false;
      const skillNames = decoration.skills.flatMap(([treeId]) => {
        const name = trees.get(treeId)?.name;
        return name ? [name.en, name.fr] : [];
      });
      return matchesQuery([decoration.name.en, decoration.name.fr, ...skillNames], deferredQuery);
    });
  }, [decorations, skills, slots, deferredQuery]);

  return (
    <ListPage
      title={t`Decorations`}
      count={visible.length}
      filters={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:w-72">
            <SearchField value={query} onChange={setQuery} placeholder={t`Name or skill`} />
          </div>
          <ChipGroup
            label={t`Slots`}
            value={slots}
            onChange={setSlots}
            options={[
              { value: "all", label: t`All` },
              ...["1", "2", "3"].map((value) => ({ value, label: <Slots count={Number(value)} /> })),
            ]}
          />
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No decoration matches this filter.`} />
      ) : (
        <ul>
          {visible.map((decoration) => (
            <DecorationRow key={decoration.id} decoration={decoration} />
          ))}
        </ul>
      )}
    </ListPage>
  );
}
