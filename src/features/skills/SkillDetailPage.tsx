import { useMemo } from "react";
import { useLingui } from "@lingui/react/macro";
import type { Armor, Decoration, SkillTree } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { PageHeader, Section } from "@/components/Page";
import { Segmented } from "@/components/Controls";
import { EntityLink } from "@/components/EntityLink";
import { RequireEntity, ShowMore } from "@/components/Detail";
import { useLocaleText } from "@/i18n/useLocaleText";
import { formatSigned } from "@/lib/format";
import { useDocumentTitle, useRecordVisit, useRouteId, useUrlState } from "@/lib/hooks";

/** Gear that gives points in one tree, most points first. */
function withPoints<T extends Armor | Decoration>(gear: T[], treeId: number): [T, number][] {
  return gear
    .map((piece): [T, number] => [piece, piece.skills.find(([id]) => id === treeId)?.[1] ?? 0])
    .filter(([, points]) => points > 0)
    .sort((a, b) => b[1] - a[1] || b[0].rarity - a[0].rarity);
}

function Points({ value }: { value: number }) {
  const { i18n } = useLingui();
  return <span className="tabular font-mono text-sm font-medium text-good">{formatSigned(value, i18n.locale)}</span>;
}

function SkillDetail({ tree }: { tree: SkillTree }) {
  const { t } = useLingui();
  const { tr, other, isFallback } = useLocaleText();
  const armor = useDataset("armor");
  const decorations = useDataset("decorations");
  const [hunter, setHunter] = useUrlState("hunter", "all");
  useDocumentTitle(tr(tree.name));
  useRecordVisit("skill", tree.id);

  const jewels = useMemo(() => withPoints(decorations, tree.id), [decorations, tree.id]);
  const pieces = useMemo(
    () =>
      withPoints(armor, tree.id).filter(
        ([piece]) => hunter === "all" || piece.hunter === hunter || piece.hunter === "both",
      ),
    [armor, tree.id, hunter],
  );
  const sorted = [...tree.skills].sort((a, b) => b.points - a.points);

  return (
    <article>
      <PageHeader title={tr(tree.name)} subtitle={other(tree.name)} />

      <Section title={t`Activated skills`}>
        <ul className="divide-y divide-line">
          {sorted.map((skill) => (
            <li key={skill.points} className="flex gap-4 py-2.5">
              <span
                className={`tabular w-10 shrink-0 text-right font-mono text-sm font-semibold ${
                  skill.points < 0 ? "text-bad" : "text-good"
                }`}
              >
                {skill.points > 0 ? `+${skill.points}` : skill.points}
              </span>
              <div className="min-w-0">
                <p className="font-medium">{tr(skill.name)}</p>
                {skill.description && (
                  <p className={`mt-0.5 text-sm text-muted ${isFallback(skill.description) ? "italic" : ""}`}>
                    {tr(skill.description)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {jewels.length > 0 && (
        <Section title={t`Decorations`} count={jewels.length}>
          <ul className="divide-y divide-line">
            {jewels.map(([decoration, points]) => (
              <li key={decoration.id}>
                <EntityLink kind="decoration" id={decoration.id} trailing={<Points value={points} />} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {pieces.length > 0 && (
        <Section
          title={t`Armor`}
          count={pieces.length}
          actions={
            <Segmented
              label={t`Hunter type`}
              value={hunter}
              onChange={setHunter}
              options={[
                { value: "all", label: t`All` },
                { value: "blade", label: t`Blademaster` },
                { value: "gunner", label: t`Gunner` },
              ]}
            />
          }
        >
          <ShowMore
            key={hunter}
            items={pieces}
            limit={20}
            moreLabel={(hidden) => t`Show ${hidden} more`}
            render={([piece, points]) => (
              <li key={piece.id}>
                <EntityLink kind="armor" id={piece.id} trailing={<Points value={points} />} />
              </li>
            )}
          />
        </Section>
      )}
    </article>
  );
}

export default function SkillDetailPage() {
  const id = useRouteId();
  const trees = useDataset("skills");
  return (
    <RequireEntity entity={id === null ? undefined : byId(trees).get(id)}>
      {(tree) => <SkillDetail key={tree.id} tree={tree} />}
    </RequireEntity>
  );
}
