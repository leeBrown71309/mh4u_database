/**
 * Fills two gaps of the MH4U database: French quest names and objectives, and the kinsect type and
 * levels of the Insect Glaives.
 *
 * Kiranico publishes the same quest lists in English and French, in the same order. We download
 * the 6 list pages once (cached in `sources/kiranico/`, polite delay between requests), pair the
 * EN and FR rows by position, then match the EN row to the database quest by hub, stars and name.
 * Output: `sources/kiranico-quests-fr.json`, keyed by database quest id.
 *
 * The Insect Glaive tree page embeds its data as JSON; the glaives are paired with the database ones
 * by position and checked on tree shape and name. Output: `sources/kiranico-kinsects.json`, keyed by
 * database weapon id.
 */
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SOURCES_DIR, sleep } from "./lib/util.ts";
import { normalizeName, parseKiranicoGlaives, parseKiranicoQuestRows } from "./lib/kiranico.ts";

const CACHE_DIR = join(SOURCES_DIR, "kiranico");
const REQUEST_DELAY_MS = 1500;

const PAGES = [
  { hub: "Caravan", en: "/en/mh4u/quest/caravan", fr: "/fr/mh4u/qu%C3%AAte/caravane" },
  { hub: "Guild", en: "/en/mh4u/quest/guild", fr: "/fr/mh4u/qu%C3%AAte/guilde" },
  { hub: "Event", en: "/en/mh4u/quest/event", fr: "/fr/mh4u/qu%C3%AAte/evenement" },
] as const;

async function getPage(path: string, cacheName: string): Promise<string> {
  const cachePath = join(CACHE_DIR, cacheName);
  if (existsSync(cachePath)) return readFileSync(cachePath, "utf8");
  await sleep(REQUEST_DELAY_MS);
  const response = await fetch(`https://kiranico.com${path}`, {
    headers: { "User-Agent": "mh4u-database-pipeline (personal fan project)" },
  });
  if (!response.ok) throw new Error(`Kiranico ${path}: HTTP ${response.status}`);
  const html = await response.text();
  writeFileSync(cachePath, html);
  return html;
}

interface DbQuest {
  _id: number;
  name: string;
  hub: string;
  stars: number;
}

mkdirSync(CACHE_DIR, { recursive: true });
const db = new Database(join(SOURCES_DIR, "mh4u.db"), { readonly: true });
const quests = db.query<DbQuest, []>("select _id, name, hub, stars from quests").all();

const result: Record<number, { name: string; goal: string; subGoal: string }> = {};
let unmatched = 0;

/** Kiranico placeholders for text it does not have. */
const isMissing = (text: string): boolean => text === "" || text === "#N/A" || text === "???";

for (const page of PAGES) {
  const enRows = parseKiranicoQuestRows(await getPage(page.en, `${page.hub}-en.html`));
  const frRows = parseKiranicoQuestRows(await getPage(page.fr, `${page.hub}-fr.html`));
  // Kiranico lists the quests in database id order: pair rows by position, then check the stars and name.
  const hubQuests = quests.filter((q) => q.hub === page.hub).sort((a, b) => a._id - b._id);
  if (enRows.length !== hubQuests.length || frRows.length !== hubQuests.length) {
    throw new Error(`${page.hub}: ${hubQuests.length} quests in the database, ${enRows.length} EN / ${frRows.length} FR rows`);
  }
  hubQuests.forEach((quest, index) => {
    const enRow = enRows[index]!;
    const frRow = frRows[index]!;
    const sameName = isMissing(enRow.name) || normalizeName(enRow.name) === normalizeName(quest.name);
    if (enRow.stars !== quest.stars || frRow.stars !== quest.stars || !sameName) {
      console.warn(`${page.hub} #${quest._id}: "${quest.name}" does not match Kiranico row "${enRow.name}"`);
      if (enRow.stars !== quest.stars) return;
    }
    if (isMissing(frRow.name)) {
      unmatched += 1;
      return;
    }
    result[quest._id] = {
      name: frRow.name,
      goal: isMissing(frRow.goal) ? "" : frRow.goal,
      subGoal: isMissing(frRow.subGoal) ? "" : frRow.subGoal,
    };
  });
}

writeFileSync(join(SOURCES_DIR, "kiranico-quests-fr.json"), JSON.stringify(result, null, 1));
console.log(`French quests: ${Object.keys(result).length}/${quests.length} translated, ${unmatched} without a French name`);

// ---------------------------------------------------------------- kinsects of the Insect Glaives

interface DbGlaive {
  _id: number;
  parent_id: number;
  name: string;
}

const glaives = db
  .query<DbGlaive, []>(
    `select w._id, w.parent_id, i.name from weapons w join items i on i._id = w._id
     where w.wtype = 'Insect Glaive' order by w._id`,
  )
  .all();
const kiranicoGlaives = parseKiranicoGlaives(await getPage("/en/mh4u/weapon/insectglaive", "insect-glaive-en.html"));
if (kiranicoGlaives.length !== glaives.length) {
  throw new Error(`Insect Glaives: ${glaives.length} in the database, ${kiranicoGlaives.length} on Kiranico`);
}

// Both sources list the glaives in the same id order: pair them by position, then check that the
// upgrade trees have the same shape and that names agree (Kiranico names its 2 Japanese-only DLC
// glaives "dummyN", so a dummy name is accepted).
const dbIndex = new Map(glaives.map((glaive, index) => [glaive._id, index]));
const kiranicoIndex = new Map(kiranicoGlaives.map((glaive, index) => [glaive.id, index]));
const kinsects: Record<number, { type: "Blunt" | "Cutting"; levels: [number, number] }> = {};
glaives.forEach((glaive, index) => {
  const source = kiranicoGlaives[index]!;
  const parentIndex = glaive.parent_id > 0 ? dbIndex.get(glaive.parent_id) : undefined;
  const sourceParentIndex = source.parentId ? kiranicoIndex.get(source.parentId) : undefined;
  const sameName = /^dummy\d+$/.test(source.name) || normalizeName(source.name) === normalizeName(glaive.name);
  if (parentIndex !== sourceParentIndex || !sameName) {
    throw new Error(`Glaive #${glaive._id} "${glaive.name}" does not match Kiranico #${source.id} "${source.name}"`);
  }
  kinsects[glaive._id] = { type: source.kinsectType, levels: source.kinsectLevels };
});

writeFileSync(join(SOURCES_DIR, "kiranico-kinsects.json"), JSON.stringify(kinsects, null, 1));
console.log(`Kinsects: ${Object.keys(kinsects).length}/${glaives.length} Insect Glaives`);
