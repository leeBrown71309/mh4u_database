import { useLingui } from "@lingui/react/macro";
import type { Decoration } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { PageHeader, Section, StatGrid } from "@/components/Page";
import { RarityBadge, Slots } from "@/components/Badges";
import { RequireEntity } from "@/components/Detail";
import { MaterialList, SubHeading } from "@/components/MaterialList";
import { SkillPointsList } from "@/components/SkillPointsList";
import { useLocaleText } from "@/i18n/useLocaleText";
import { useDocumentTitle, useRecordVisit, useRouteId } from "@/lib/hooks";

function DecorationDetail({ decoration }: { decoration: Decoration }) {
  const { t } = useLingui();
  const { tr, other } = useLocaleText();
  useDocumentTitle(tr(decoration.name));
  useRecordVisit("decoration", decoration.id);

  return (
    <article>
      <PageHeader
        title={tr(decoration.name)}
        subtitle={other(decoration.name)}
        icon={decoration.icon}
        meta={<RarityBadge rarity={decoration.rarity} />}
      />
      <div className="mb-6">
        <StatGrid stats={[{ label: t`Slots used`, value: <Slots count={decoration.slots} /> }]} />
      </div>
      <Section title={t`Skills`}>
        <div className="max-w-xl">
          <SkillPointsList skills={decoration.skills} />
        </div>
      </Section>
      {decoration.recipes.length > 0 && (
        <Section title={decoration.recipes.length > 1 ? t`Recipes` : t`Recipe`}>
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
            {decoration.recipes.map((recipe, index) => (
              <div key={index}>
                {decoration.recipes.length > 1 && <SubHeading>{t`Option ${index + 1}`}</SubHeading>}
                <MaterialList materials={recipe} />
              </div>
            ))}
          </div>
        </Section>
      )}
    </article>
  );
}

export default function DecorationDetailPage() {
  const id = useRouteId();
  const decorations = useDataset("decorations");
  return (
    <RequireEntity entity={id === null ? undefined : byId(decorations).get(id)}>
      {(decoration) => <DecorationDetail key={decoration.id} decoration={decoration} />}
    </RequireEntity>
  );
}
