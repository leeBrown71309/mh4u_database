import { useLingui } from "@lingui/react/macro";
import type { Monster, Quest } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId, dropsByMonster, questsByMonster } from "@/data/selectors";
import { PageHeader, Section } from "@/components/Page";
import { Pill, StarRating } from "@/components/Badges";
import { DataTable } from "@/components/DataTable";
import { EntityLink } from "@/components/EntityLink";
import { JumpNav, RequireEntity, RowValue } from "@/components/Detail";
import { useLocaleText } from "@/i18n/useLocaleText";
import { SPECIES, STATUSES, useLabels } from "@/i18n/labels";
import { useDocumentTitle, useRecordVisit, useRouteId } from "@/lib/hooks";
import { QuestRow } from "@/features/quests/QuestRow";
import { MonsterWeaknesses } from "./MonsterWeaknesses";
import { MonsterHitzones } from "./MonsterHitzones";
import { MonsterRewards } from "./MonsterRewards";

const HUB_ORDER = ["Caravan", "Guild", "Event", "Arena"];

function sortQuests(quests: Quest[]): Quest[] {
  return [...quests].sort(
    (a, b) => HUB_ORDER.indexOf(a.hub) - HUB_ORDER.indexOf(b.hub) || a.stars - b.stars || a.id - b.id,
  );
}

function Habitats({ monster }: { monster: Monster }) {
  const { t } = useLingui();
  return (
    <ul className="divide-y divide-line">
      {monster.habitats.map((habitat) => (
        <li key={habitat.location} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
          <div className="min-w-48 flex-1">
            <EntityLink kind="location" id={habitat.location} iconSize={36} />
          </div>
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <div className="flex gap-1.5">
              <dt className="text-faint">{t`Start`}</dt>
              <dd className="tabular font-mono">{habitat.start}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-faint">{t`Moves to`}</dt>
              <dd className="tabular font-mono">{habitat.move.join(", ")}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-faint">{t`Rests in`}</dt>
              <dd className="tabular font-mono">{habitat.rest}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

function StatusTable({ monster }: { monster: Monster }) {
  const { t } = useLingui();
  const label = useLabels();
  return (
    <DataTable
      caption={t`Status thresholds`}
      columns={[
        { key: "status", header: t`Status` },
        { key: "initial", header: t`First`, numeric: true },
        { key: "increase", header: t`Increase`, numeric: true },
        { key: "max", header: t`Max`, numeric: true },
        { key: "duration", header: t`Duration`, numeric: true },
        { key: "damage", header: t`Damage`, numeric: true },
      ]}
      rows={monster.status.map((status) => ({
        key: status.status,
        cells: [
          label(STATUSES, status.status),
          status.initial,
          `+${status.increase}`,
          status.max,
          status.duration ? `${status.duration} s` : "·",
          status.damage || "·",
        ],
      }))}
    />
  );
}

function MonsterDetail({ monster }: { monster: Monster }) {
  const { t } = useLingui();
  const { tr, other } = useLocaleText();
  const label = useLabels();
  const drops = useDataset("drops");
  const quests = useDataset("quests");
  const rewards = dropsByMonster(drops).get(monster.id) ?? [];
  const relatedQuests = sortQuests(questsByMonster(quests).get(monster.id) ?? []);
  useDocumentTitle(tr(monster.name));
  useRecordVisit("monster", monster.id);

  return (
    <article>
      <PageHeader
        title={tr(monster.name)}
        subtitle={other(monster.name)}
        icon={monster.icon}
        iconSize={88}
        meta={
          <>
            {monster.species && <Pill>{label(SPECIES, monster.species)}</Pill>}
            <Pill>{monster.size === "large" ? t`Large monster` : t`Small monster`}</Pill>
            {monster.danger !== undefined && monster.danger > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs text-faint">
                {t`Danger`}
                <StarRating value={monster.danger} label={t`Danger ${monster.danger}`} />
              </span>
            )}
          </>
        }
      >
        {monster.ailments.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            <span className="text-faint">{t`Inflicts`} </span>
            {monster.ailments.map((ailment) => tr(ailment)).join(", ")}
          </p>
        )}
      </PageHeader>

      <JumpNav
        links={[
          { id: "weaknesses", label: t`Weaknesses`, count: monster.weaknesses.length },
          { id: "rewards", label: t`Rewards`, count: rewards.length },
          { id: "hitzones", label: t`Hitzones`, count: monster.hitzones.length },
          { id: "habitats", label: t`Habitats`, count: monster.habitats.length },
          { id: "quests", label: t`Quests`, count: relatedQuests.length },
          { id: "status", label: t`Status`, count: monster.status.length },
        ]}
      />

      {monster.weaknesses.length > 0 && (
        <Section id="weaknesses" title={t`Weaknesses`}>
          <MonsterWeaknesses weaknesses={monster.weaknesses} />
        </Section>
      )}
      {rewards.length > 0 && (
        <Section id="rewards" title={t`Rewards`}>
          <MonsterRewards rows={rewards} conditions={drops.conditions} />
        </Section>
      )}
      {monster.hitzones.length > 0 && (
        <Section id="hitzones" title={t`Hitzones`}>
          <MonsterHitzones hitzones={monster.hitzones} />
        </Section>
      )}
      {monster.habitats.length > 0 && (
        <Section id="habitats" title={t`Habitats`} count={monster.habitats.length}>
          <Habitats monster={monster} />
        </Section>
      )}
      {relatedQuests.length > 0 && (
        <Section id="quests" title={t`Quests`} count={relatedQuests.length}>
          <ul className="divide-y divide-line">
            {relatedQuests.map((quest) => (
              <QuestRow
                key={quest.id}
                quest={quest}
                showHub
                trailing={
                  quest.monsters.find((entry) => entry.id === monster.id)?.unstable ? (
                    <RowValue>{t`Unstable`}</RowValue>
                  ) : undefined
                }
              />
            ))}
          </ul>
        </Section>
      )}
      {monster.status.length > 0 && (
        <Section id="status" title={t`Status`}>
          <StatusTable monster={monster} />
        </Section>
      )}
      {monster.notes && (
        <Section title={t`Notes`}>
          <p className="max-w-[70ch] leading-relaxed text-muted">{tr(monster.notes)}</p>
        </Section>
      )}
    </article>
  );
}

export default function MonsterDetailPage() {
  const id = useRouteId();
  const monsters = useDataset("monsters");
  return (
    <RequireEntity entity={id === null ? undefined : byId(monsters).get(id)}>
      {(monster) => <MonsterDetail key={monster.id} monster={monster} />}
    </RequireEntity>
  );
}
