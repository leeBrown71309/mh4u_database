import { useDeferredValue, useMemo } from "react";
import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import type { SkillTree } from "@/data/schema";
import { useDataset } from "@/data/store";
import { entityHref } from "@/data/links";
import { ListPage } from "@/components/Page";
import { SearchField } from "@/components/Controls";
import { EmptyState } from "@/components/States";
import { useLocaleText } from "@/i18n/useLocaleText";
import { matchesQuery } from "@/lib/search";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";

function SkillTreeRow({ tree }: { tree: SkillTree }) {
  const { tr } = useLocaleText();
  const positive = tree.skills.filter((skill) => skill.points > 0);
  return (
    <li>
      <Link
        to={entityHref("skill", tree.id)}
        className="flex min-h-14 flex-col justify-center border-b border-line py-2 hover:text-accent"
      >
        <span className="font-medium">{tr(tree.name)}</span>
        {positive.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {positive.map((skill) => (
              <span key={skill.points} className="inline-flex items-center gap-1">
                {tr(skill.name)}
                {/* The activation threshold is what players compare between trees: make it stand out. */}
                <span className="tabular rounded bg-good/12 px-1 py-px font-mono font-semibold text-good">
                  {skill.points}
                </span>
              </span>
            ))}
          </span>
        )}
      </Link>
    </li>
  );
}

export default function SkillListPage() {
  const { t } = useLingui();
  const trees = useDataset("skills");
  const { tr } = useLocaleText();
  const [query, setQuery] = useUrlState("q", "");
  const deferredQuery = useDeferredValue(query);
  useDocumentTitle(t`Skills`);

  // Players search by the activated skill ("Attack Up (M)") as often as by the tree ("Attack").
  const visible = useMemo(
    () =>
      trees
        .filter((tree) =>
          matchesQuery(
            [tree.name.en, tree.name.fr, ...tree.skills.flatMap((skill) => [skill.name.en, skill.name.fr])],
            deferredQuery,
          ),
        )
        .sort((a, b) => tr(a.name).localeCompare(tr(b.name))),
    [trees, deferredQuery, tr],
  );

  return (
    <ListPage
      title={t`Skills`}
      count={visible.length}
      filters={
        <div className="sm:w-80">
          <SearchField value={query} onChange={setQuery} placeholder={t`Skill tree or skill`} />
        </div>
      }
    >
      {visible.length === 0 ? (
        <EmptyState title={t`No skill matches this filter.`} />
      ) : (
        <ul className="grid gap-x-8 md:grid-cols-2">
          {visible.map((tree) => (
            <SkillTreeRow key={tree.id} tree={tree} />
          ))}
        </ul>
      )}
    </ListPage>
  );
}
