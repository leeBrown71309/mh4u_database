import { useMemo } from "react";
import { useLingui } from "@lingui/react/macro";
import { ArrowsOut } from "@phosphor-icons/react";
import type { GatheringRow, Location } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId, gatheringByLocation } from "@/data/selectors";
import { imageUrl } from "@/data/links";
import { PageHeader, Section } from "@/components/Page";
import { ImageViewer, useImageViewer } from "@/components/ImageViewer";
import { EntityLink } from "@/components/EntityLink";
import { RequireEntity, RowValue } from "@/components/Detail";
import { RankTabs, ranksOf, useRank } from "@/components/RankTabs";
import { SubHeading } from "@/components/MaterialList";
import { useLocaleText } from "@/i18n/useLocaleText";
import { GATHER_SITES, useAreaLabel, useLabels } from "@/i18n/labels";
import { formatPercent } from "@/lib/format";
import { useDocumentTitle, useRecordVisit, useRouteId } from "@/lib/hooks";

/** Camp first, then areas in numeric order, then the secret area. */
function areaOrder(area: string): number {
  if (area === "Camp") return -1;
  const number = /\d+/.exec(area)?.[0];
  return number ? Number(number) : 1000;
}

interface GatherEntry {
  item: number;
  site: string;
  /** One rate per gathering point of that kind in the area, best first. */
  percents: number[];
}

/**
 * Merges the rows of one area: the source lists each gathering point separately, so a common item
 * would otherwise appear five times in a row. Sorted by site kind, then best rate.
 */
function mergeArea(rows: GatheringRow[]): GatherEntry[] {
  const entries = new Map<string, GatherEntry>();
  for (const [item, , , , site, , percent] of rows) {
    const key = `${site}-${item}`;
    const entry = entries.get(key) ?? { item, site, percents: [] };
    entry.percents.push(percent);
    entries.set(key, entry);
  }
  return [...entries.values()]
    .map((entry) => ({ ...entry, percents: entry.percents.sort((a, b) => b - a) }))
    .sort((a, b) => a.site.localeCompare(b.site) || b.percents[0]! - a.percents[0]!);
}

function GatheringByArea({ rows }: { rows: GatheringRow[] }) {
  const { i18n } = useLingui();
  const label = useLabels();
  const areaLabel = useAreaLabel();
  const ranks = ranksOf(rows);
  const [rank, setRank] = useRank(ranks);
  const areas = useMemo(() => {
    const groups = new Map<string, GatheringRow[]>();
    for (const row of rows) if (row[2] === rank) groups.set(row[3], [...(groups.get(row[3]) ?? []), row]);
    return [...groups.entries()]
      .sort(([a], [b]) => areaOrder(a) - areaOrder(b))
      .map(([area, areaRows]) => [area, mergeArea(areaRows)] as const);
  }, [rows, rank]);

  return (
    <>
      <div className="mb-4">
        <RankTabs ranks={ranks} value={rank} onChange={setRank} />
      </div>
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
        {areas.map(([area, entries]) => (
          <div key={area}>
            <SubHeading>{areaLabel(area)}</SubHeading>
            <ul className="divide-y divide-line">
              {entries.map((entry) => (
                <li key={`${entry.site}-${entry.item}`}>
                  <EntityLink
                    kind="item"
                    id={entry.item}
                    className="min-h-10"
                    trailing={
                      <span className="flex shrink-0 flex-col items-end">
                        <RowValue>{entry.percents.map((value) => formatPercent(value, i18n.locale)).join(" · ")}</RowValue>
                        <span className="text-xs text-faint">{label(GATHER_SITES, entry.site)}</span>
                      </span>
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

function LocationDetail({ location }: { location: Location }) {
  const { t } = useLingui();
  const { tr, other } = useLocaleText();
  const monsters = useDataset("monsters");
  const gathering = useDataset("gathering");
  const viewer = useImageViewer("map");
  useDocumentTitle(tr(location.name));
  useRecordVisit("location", location.id);

  const residents = useMemo(
    () => monsters.filter((monster) => monster.habitats.some((habitat) => habitat.location === location.id)),
    [monsters, location.id],
  );
  const gatherRows = gatheringByLocation(gathering).get(location.id) ?? [];

  return (
    <article>
      <PageHeader title={tr(location.name)} subtitle={other(location.name)} />
      <button
        type="button"
        onClick={viewer.open}
        className="group relative mb-8 block w-full overflow-hidden rounded-xl border border-line bg-surface-2"
        aria-label={t`Enlarge the map`}
      >
        <img
          src={imageUrl(location.map)}
          alt={t`Map of ${tr(location.name)}`}
          loading="lazy"
          className="mx-auto max-h-[60vh] w-auto object-contain"
        />
        <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition-transform duration-150 group-hover:scale-105">
          <ArrowsOut size={14} />
          {t`Enlarge`}
        </span>
      </button>
      {viewer.isOpen && (
        <ImageViewer src={imageUrl(location.map)} alt={t`Map of ${tr(location.name)}`} onClose={viewer.close} />
      )}

      {residents.length > 0 && (
        <Section title={t`Monsters`} count={residents.length}>
          <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {residents.map((monster) => (
              <li key={monster.id} className="border-b border-line">
                <EntityLink kind="monster" id={monster.id} iconSize={32} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {gatherRows.length > 0 && (
        <Section title={t`Gathering`}>
          <GatheringByArea rows={gatherRows} />
        </Section>
      )}
    </article>
  );
}

export default function LocationDetailPage() {
  const id = useRouteId();
  const locations = useDataset("locations");
  return (
    <RequireEntity entity={id === null ? undefined : byId(locations).get(id)}>
      {(location) => <LocationDetail key={location.id} location={location} />}
    </RequireEntity>
  );
}
