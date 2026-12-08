import { use } from "react";
import type {
  Armor,
  CombinationRow,
  Decoration,
  Drops,
  GatheringRow,
  IndexEntry,
  Item,
  ItemUsage,
  Location,
  Meta,
  Misc,
  Monster,
  Quest,
  QuestRewardRow,
  SkillTree,
  Weapon,
} from "./schema";

/** Every generated file of `public/data/`, with its content type. */
export interface Datasets {
  meta: Meta;
  index: IndexEntry[];
  items: Item[];
  monsters: Monster[];
  drops: Drops;
  gathering: GatheringRow[];
  locations: Location[];
  quests: Quest[];
  "quest-rewards": QuestRewardRow[];
  combining: CombinationRow[];
  weapons: Weapon[];
  armor: Armor[];
  decorations: Decoration[];
  skills: SkillTree[];
  usage: Record<string, ItemUsage>;
  misc: Misc;
  /** Every icon path, for the offline download */
  images: string[];
}

export type DatasetName = keyof Datasets;

const cache = new Map<DatasetName, Promise<unknown>>();

/**
 * Loads a data file once per session. Files are immutable for a given app version and the
 * service worker serves them offline, so a module-level promise cache is all we need.
 */
export function loadDataset<N extends DatasetName>(name: N): Promise<Datasets[N]> {
  let promise = cache.get(name) as Promise<Datasets[N]> | undefined;
  if (!promise) {
    promise = fetch(`${import.meta.env.BASE_URL}data/${name}.json`).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${name} (HTTP ${response.status})`);
      return response.json() as Promise<Datasets[N]>;
    });
    // A failed request must be retried on the next render, not cached forever.
    promise.catch(() => cache.delete(name));
    cache.set(name, promise);
  }
  return promise;
}

/** Suspends the calling component until the data file is loaded. */
export function useDataset<N extends DatasetName>(name: N): Datasets[N] {
  return use(loadDataset(name));
}

/** Memoizes a value derived from a dataset (lookup maps, groupings) for the whole session. */
export function derived<T extends object, R>(compute: (source: T) => R): (source: T) => R {
  const results = new WeakMap<T, R>();
  return (source: T) => {
    let result = results.get(source);
    if (result === undefined) {
      result = compute(source);
      results.set(source, result);
    }
    return result;
  };
}
