import { useLingui } from "@lingui/react/macro";
import type { Quest, QuestRewardRow } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId, questUnlocks, rewardsByQuest } from "@/data/selectors";
import { PageHeader, Section, StatGrid, type Stat } from "@/components/Page";
import { Pill, QuestStars } from "@/components/Badges";
import { EntityLink, EntityName } from "@/components/EntityLink";
import { RequireEntity, RowValue } from "@/components/Detail";
import { useLocaleText } from "@/i18n/useLocaleText";
import { QUEST_HUBS, REWARD_SLOTS, useLabels } from "@/i18n/labels";
import { formatNumber, formatPercent } from "@/lib/format";
import { useDocumentTitle, useRecordVisit, useRouteId } from "@/lib/hooks";
import { QuestRow } from "./QuestRow";

const SLOT_ORDER = ["A", "B", "Sub"];

function Rewards({ rows }: { rows: QuestRewardRow[] }) {
  const { i18n } = useLingui();
  const label = useLabels();
  const slots = SLOT_ORDER.filter((slot) => rows.some((row) => row[2] === slot));
  return (
    <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
      {slots.map((slot) => (
        <div key={slot}>
          <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{label(REWARD_SLOTS, slot)}</h3>
          <ul className="divide-y divide-line">
            {rows
              .filter((row) => row[2] === slot)
              .sort((a, b) => b[3] - a[3])
              .map((row, index) => (
                <li key={`${row[1]}-${index}`}>
                  <EntityLink
                    kind="item"
                    id={row[1]}
                    className="min-h-10"
                    trailing={
                      <RowValue>
                        {row[4] > 1 && <span className="mr-2 text-faint">×{row[4]}</span>}
                        {formatPercent(row[3], i18n.locale)}
                      </RowValue>
                    }
                  />
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function QuestDetail({ quest }: { quest: Quest }) {
  const { t, i18n } = useLingui();
  const { tr, other, isFallback } = useLocaleText();
  const label = useLabels();
  const quests = useDataset("quests");
  const rewardRows = useDataset("quest-rewards");
  const rewards = rewardsByQuest(rewardRows).get(quest.id) ?? [];
  const questMap = byId(quests);
  const prerequisites = quest.prerequisites.map((id) => questMap.get(id)).filter((entry): entry is Quest => !!entry);
  const unlocks = questUnlocks(quests).get(quest.id) ?? [];
  const money = (value: number) => `${formatNumber(value, i18n.locale)} z`;
  useDocumentTitle(tr(quest.name));
  useRecordVisit("quest", quest.id);

  const stats: Stat[] = [
    { label: t`Location`, value: <EntityName kind="location" id={quest.location} /> },
    ...(quest.timeLimit ? [{ label: t`Time limit`, value: t`${quest.timeLimit} min` }] : []),
    { label: t`Reward`, value: money(quest.reward) },
    ...(quest.fee ? [{ label: t`Fee`, value: money(quest.fee) }] : []),
    ...(quest.hrp ? [{ label: t`HR points`, value: formatNumber(quest.hrp, i18n.locale) }] : []),
    ...(quest.subReward ? [{ label: t`Subquest reward`, value: money(quest.subReward) }] : []),
    ...(quest.subHrp ? [{ label: t`Subquest HR points`, value: formatNumber(quest.subHrp, i18n.locale) }] : []),
    ...(quest.players ? [{ label: t`Hunters`, value: quest.players }] : []),
  ];

  return (
    <article>
      <PageHeader
        title={tr(quest.name)}
        subtitle={other(quest.name)}
        meta={
          <>
            <Pill>{label(QUEST_HUBS, quest.hub)}</Pill>
            <QuestStars stars={quest.stars} />
            {quest.type === "Key" && <Pill tone="accent">{t`Key quest`}</Pill>}
            {quest.type === "Urgent" && <Pill tone="bad">{t`Urgent quest`}</Pill>}
            {isFallback(quest.name) && <Pill>{t`No French name in the sources`}</Pill>}
          </>
        }
      />

      {(quest.goal.en || quest.subGoal) && (
        <dl className="mb-6 space-y-3 rounded-xl border border-line bg-surface p-4">
          {quest.goal.en && (
            <div>
              <dt className="text-xs text-faint">{t`Main objective`}</dt>
              <dd className="mt-0.5 text-[15px] font-medium">{tr(quest.goal)}</dd>
            </div>
          )}
          {quest.subGoal && (
            <div>
              <dt className="text-xs text-faint">{t`Subquest`}</dt>
              <dd className="mt-0.5 text-[15px]">{tr(quest.subGoal)}</dd>
            </div>
          )}
        </dl>
      )}

      <div className="mb-8">
        <StatGrid stats={stats} />
      </div>

      {quest.monsters.length > 0 && (
        <Section title={t`Monsters`} count={quest.monsters.length}>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {quest.monsters.map((monster) => (
              <li key={monster.id} className="border-b border-line">
                <EntityLink
                  kind="monster"
                  id={monster.id}
                  iconSize={36}
                  trailing={monster.unstable ? <Pill>{t`Unstable`}</Pill> : undefined}
                />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {rewards.length > 0 && (
        <Section title={t`Rewards`}>
          <Rewards rows={rewards} />
        </Section>
      )}
      {prerequisites.length > 0 && (
        <Section title={t`Unlocked by`} count={prerequisites.length}>
          <ul className="divide-y divide-line">
            {prerequisites.map((entry) => (
              <QuestRow key={entry.id} quest={entry} showHub />
            ))}
          </ul>
        </Section>
      )}
      {unlocks.length > 0 && (
        <Section title={t`Unlocks`} count={unlocks.length}>
          <ul className="divide-y divide-line">
            {unlocks.map((entry) => (
              <QuestRow key={entry.id} quest={entry} showHub />
            ))}
          </ul>
        </Section>
      )}
    </article>
  );
}

export default function QuestDetailPage() {
  const id = useRouteId();
  const quests = useDataset("quests");
  return (
    <RequireEntity entity={id === null ? undefined : byId(quests).get(id)}>
      {(quest) => <QuestDetail key={quest.id} quest={quest} />}
    </RequireEntity>
  );
}
