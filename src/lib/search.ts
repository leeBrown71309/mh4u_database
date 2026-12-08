/**
 * Bilingual search over the global index. Matches French and English names at the same time,
 * ignoring case, accents and punctuation, so "epee", "Épée" and "sword" all work.
 */
import type { EntityKind, IndexEntry } from "@/data/schema";

export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
}

interface PreparedEntry {
  entry: IndexEntry;
  names: string[];
}

const preparedCache = new WeakMap<IndexEntry[], PreparedEntry[]>();

function prepare(index: IndexEntry[]): PreparedEntry[] {
  let prepared = preparedCache.get(index);
  if (!prepared) {
    prepared = index.map((entry) => ({
      entry,
      names: [entry.n.en, entry.n.fr].filter((name): name is string => !!name).map(normalizeSearch),
    }));
    preparedCache.set(index, prepared);
  }
  return prepared;
}

/** Most players look for monsters and materials first: they win ties against gear with similar names. */
const KIND_WEIGHT: Record<EntityKind, number> = {
  monster: 6,
  item: 5,
  quest: 4,
  skill: 4,
  location: 4,
  decoration: 3,
  weapon: 2,
  armor: 1,
};

function scoreName(name: string, query: string, tokens: string[]): number {
  if (name === query) return 1000;
  if (name.startsWith(query)) return 800 - Math.min(name.length, 100);
  const words = name.split(" ");
  if (tokens.every((token) => words.some((word) => word.startsWith(token)))) return 600 - Math.min(name.length, 100);
  if (name.includes(query)) return 400 - Math.min(name.length, 100);
  if (tokens.every((token) => name.includes(token))) return 200 - Math.min(name.length, 100);
  return 0;
}

export interface SearchResult {
  entry: IndexEntry;
  score: number;
}

export function searchIndex(
  index: IndexEntry[],
  query: string,
  options: { kinds?: EntityKind[]; limit?: number } = {},
): SearchResult[] {
  const normalized = normalizeSearch(query);
  if (!normalized) return [];
  const tokens = normalized.split(" ");
  const results: SearchResult[] = [];
  for (const { entry, names } of prepare(index)) {
    if (options.kinds && !options.kinds.includes(entry.k)) continue;
    let best = 0;
    for (const name of names) best = Math.max(best, scoreName(name, normalized, tokens));
    if (best > 0) results.push({ entry, score: best + KIND_WEIGHT[entry.k] });
  }
  results.sort((a, b) => b.score - a.score || a.entry.n.en.localeCompare(b.entry.n.en));
  return results.slice(0, options.limit ?? 60);
}

/** Simple contains-filter used by list pages ("filter this list"). */
export function matchesQuery(names: (string | undefined)[], query: string): boolean {
  const normalized = normalizeSearch(query);
  if (!normalized) return true;
  const tokens = normalized.split(" ");
  return names.some((name) => {
    if (!name) return false;
    const target = normalizeSearch(name);
    return tokens.every((token) => target.includes(token));
  });
}
