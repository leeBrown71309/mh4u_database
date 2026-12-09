/**
 * Converts `sources/mh4u.db` (+ French quest text and monster notes) into the JSON files of `public/data/`.
 *
 * Output is deterministic (sorted by id, no timestamps) so that a data diff only shows real changes.
 * Integrity checks run at the end: a dangling reference stops the build instead of shipping broken links.
 */
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DATA_OUT_DIR, SOURCES_DIR, sha256 } from "./lib/util.ts";
import { blank, iconSlug, parseAffinity, parseAmmo, parseAreas, parseList, parseSharpness, slugify } from "./lib/parse.ts";
import { translateAilment, translateCondition, translatePart } from "./lib/translations-fr.ts";
import { normalizeName } from "./lib/kiranico.ts";
import {
  ARENA_ID_OFFSET,
  type Armor,
  type ArmorSlot,
  type CombinationRow,
  type Decoration,
  type DropRow,
  type Drops,
  type GatheringRow,
  type IndexEntry,
  type Item,
  type ItemUsage,
  type LocaleText,
  type Location,
  type Material,
  type Meta,
  type Misc,
  type Monster,
  type Quest,
  type QuestRewardRow,
  type Rank,
  type SkillPoints,
  type SkillTree,
  type Weapon,
  type WeaponClass,
} from "../src/data/schema.ts";

type Cell = string | number | null;
type Row = Record<string, Cell>;
/** A column read from a row: `undefined` when the column does not exist, handled like SQL NULL. */
type Field = Cell | undefined;

const DB_PATH = join(SOURCES_DIR, "mh4u.db");
const SOURCE = {
  url: "https://github.com/gatheringhallstudios/MonsterHunter4UDatabase",
  commit: "62bf6ce53476acd1699c4d98d3f1aace7f371238",
};
const FIRST_ARMOR_ID = 1914;
const FIRST_WEAPON_ID = 5001;

const db = new Database(DB_PATH, { readonly: true });
const all = (sql: string): Row[] => db.query<Row, []>(sql).all();
const str = (value: Field): string => (value === null || value === undefined ? "" : String(value));
const num = (value: Field): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const warnings: string[] = [];
const warn = (message: string) => warnings.push(message);

/**
 * French is stored only when the source has it and it differs from English (proper nouns such as
 * "Rajang" are identical in both languages), which keeps the files small.
 */
function text(en: Field, fr?: Field): LocaleText {
  const english = str(en).trim();
  const french = fr === undefined || fr === null ? "" : String(fr).trim();
  return french && french !== english ? { en: english, fr: french } : { en: english };
}

function rank(value: Field): Rank {
  const r = str(value);
  if (r === "LR" || r === "HR" || r === "G") return r;
  throw new Error(`Unknown rank "${r}"`);
}

// ---------------------------------------------------------------- items & components

const itemRows = all("select * from items order by _id");
const itemById = new Map(itemRows.map((row) => [num(row._id), row]));

const componentsByCreated = new Map<number, Row[]>();
for (const row of all("select * from components order by _id")) {
  const id = num(row.created_item_id);
  componentsByCreated.set(id, [...(componentsByCreated.get(id) ?? []), row]);
}

/** Materials of a recipe, without the previous weapon of an upgrade tree (shown as the tree itself). */
function materials(createdId: number, type: string): Material[] {
  const seen = new Set<string>();
  const result: Material[] = [];
  for (const row of componentsByCreated.get(createdId) ?? []) {
    if (str(row.type) !== type) continue;
    const itemId = num(row.component_item_id);
    if (itemId >= FIRST_WEAPON_ID) continue;
    const key = `${itemId}:${num(row.quantity)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push([itemId, num(row.quantity)]);
  }
  return result;
}

const items: Item[] = itemRows
  .filter((row) => num(row._id) < FIRST_ARMOR_ID)
  .map((row) => {
    const description = blank(str(row.description));
    const icon = blank(str(row.icon_name));
    return {
      id: num(row._id),
      name: text(row.name, row.name_fr),
      type: blank(str(row.type)) ?? "Other",
      rarity: num(row.rarity),
      carry: num(row.carry_capacity),
      buy: num(row.buy),
      sell: num(row.sell),
      ...(icon ? { icon: `items/${iconSlug(icon)}` } : {}),
      ...(description ? { description: text(description) } : {}),
    };
  });

// ---------------------------------------------------------------- skills

const skillRows = all("select * from skills order by skill_tree_id, required_skill_tree_points");
const skills: SkillTree[] = all("select * from skill_trees order by _id").map((tree) => ({
  id: num(tree._id),
  name: text(tree.name, tree.name_fr),
  skills: skillRows
    .filter((skill) => num(skill.skill_tree_id) === num(tree._id))
    .map((skill) => {
      const description = blank(str(skill.description));
      return {
        points: num(skill.required_skill_tree_points),
        name: text(skill.name, skill.name_fr),
        ...(description ? { description: text(description, skill.description_fr) } : {}),
      };
    }),
}));

const skillPointsByItem = new Map<number, SkillPoints[]>();
for (const row of all("select * from item_to_skill_tree order by _id")) {
  const id = num(row.item_id);
  if (num(row.point_value) === 0) continue;
  skillPointsByItem.set(id, [...(skillPointsByItem.get(id) ?? []), [num(row.skill_tree_id), num(row.point_value)]]);
}

// ---------------------------------------------------------------- decorations

const decorations: Decoration[] = all("select * from decorations order by _id").map((row) => {
  const id = num(row._id);
  const item = itemById.get(id)!;
  const icon = blank(str(item.icon_name));
  const recipes = ["Create A", "Create B", "Create"]
    .map((type) => materials(id, type))
    .filter((recipe) => recipe.length > 0);
  return {
    id,
    name: text(item.name, item.name_fr),
    rarity: num(item.rarity),
    slots: num(row.num_slots),
    ...(icon ? { icon: `items/${iconSlug(icon)}` } : {}),
    skills: skillPointsByItem.get(id) ?? [],
    recipes,
  };
});

// ---------------------------------------------------------------- armor

const SLOT: Record<string, ArmorSlot> = { Head: "head", Body: "body", Arms: "arms", Waist: "waist", Legs: "legs" };

const armor: Armor[] = all("select * from armor order by _id").map((row) => {
  const id = num(row._id);
  const item = itemById.get(id)!;
  const slot = SLOT[str(row.slot)];
  if (!slot) throw new Error(`Armor ${id}: unknown slot ${str(row.slot)}`);
  const hunter = str(row.hunter_type).toLowerCase();
  const gender = str(row.gender).toLowerCase();
  if (!hunter) warn(`Armor ${id}: blank hunter type, treated as "both"`);
  const maxDefense = row.max_defense === null ? undefined : num(row.max_defense);
  return {
    id,
    name: text(item.name, item.name_fr),
    slot,
    hunter: hunter === "blade" || hunter === "gunner" ? hunter : "both",
    gender: gender === "male" || gender === "female" ? gender : "both",
    rarity: num(item.rarity),
    defense: num(row.defense),
    ...(maxDefense !== undefined ? { maxDefense } : {}),
    resistances: [num(row.fire_res), num(row.water_res), num(row.thunder_res), num(row.ice_res), num(row.dragon_res)],
    slots: num(row.num_slots),
    skills: skillPointsByItem.get(id) ?? [],
    materials: materials(id, "Create"),
    price: num(item.buy),
  };
});

// ---------------------------------------------------------------- weapons

const elementOf = (type: Field, value: Field): [string, number] | undefined => {
  const name = blank(str(type));
  return name ? [name, num(value)] : undefined;
};

const optionalCost = (value: Field): number | undefined => {
  const raw = blank(str(value));
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const kinsectsPath = join(SOURCES_DIR, "kiranico-kinsects.json");
const kinsects: Record<string, NonNullable<Weapon["kinsect"]>> = existsSync(kinsectsPath)
  ? JSON.parse(readFileSync(kinsectsPath, "utf8"))
  : {};
if (!existsSync(kinsectsPath)) warn("No kinsect data: run `bun run data:kiranico` first");

const weapons: Weapon[] = all("select * from weapons order by _id").map((row) => {
  const id = num(row._id);
  const item = itemById.get(id)!;
  const sharpnessText = blank(str(row.sharpness));
  const sharpness = parseSharpness(sharpnessText ?? null);
  if (sharpnessText && !sharpness) warn(`Weapon ${id}: unreadable sharpness "${sharpnessText}"`);
  const affinity = parseAffinity(str(row.affinity));
  if (!affinity) throw new Error(`Weapon ${id}: unreadable affinity "${str(row.affinity)}"`);
  const parent = num(row.parent_id);

  const optional = {
    element: elementOf(row.element, row.element_attack),
    element2: elementOf(row.element_2, row.element_2_attack),
    awaken: elementOf(row.awaken, row.awaken_attack),
    sharpness,
    hornNotes: blank(str(row.horn_notes)),
    shelling: blank(str(row.shelling_type)),
    phial: blank(str(row.phial)),
    kinsect: kinsects[id],
    charges: parseList(str(row.charges)),
    coatings: parseList(str(row.coatings)),
    recoil: blank(str(row.recoil)),
    reload: blank(str(row.reload_speed)),
    rapidFire: blank(str(row.rapid_fire)),
    deviation: blank(str(row.deviation)),
    ammo: parseAmmo(str(row.ammo)),
    specialAmmo: parseList(str(row.special_ammo)),
    createCost: optionalCost(row.creation_cost),
    upgradeCost: optionalCost(row.upgrade_cost),
  };
  const definedOptional = Object.fromEntries(Object.entries(optional).filter(([, value]) => value !== undefined));

  return {
    id,
    name: text(item.name, item.name_fr),
    class: str(row.wtype) as WeaponClass,
    rarity: num(item.rarity),
    parent: parent > 0 ? parent : null,
    final: num(row.final) === 1,
    attack: num(row.attack),
    affinity,
    defense: num(row.defense),
    slots: num(row.num_slots),
    create: materials(id, "Create"),
    improve: materials(id, "Improve"),
    ...definedOptional,
  };
});

// ---------------------------------------------------------------- locations, gathering

const locations: Location[] = all("select * from locations order by _id").map((row) => ({
  id: num(row._id),
  name: text(row.name, row.name_fr),
  map: `maps/${iconSlug(str(row.map))}`,
}));

const gathering: GatheringRow[] = all("select * from gathering order by _id").map((row) => [
  num(row.item_id),
  num(row.location_id),
  rank(row.rank),
  str(row.area),
  str(row.site),
  num(row.quantity),
  num(row.percentage),
]);

// ---------------------------------------------------------------- monsters

interface MhdbMonster {
  name: string;
  type?: string;
  games?: { game: string; info?: string; danger?: string }[];
}
const mhdbPath = join(SOURCES_DIR, "monster-hunter-db.json");
const mhdb: MhdbMonster[] = existsSync(mhdbPath)
  ? (JSON.parse(readFileSync(mhdbPath, "utf8")) as { monsters: MhdbMonster[] }).monsters
  : [];
const mhdbByName = new Map(mhdb.map((monster) => [normalizeName(monster.name), monster]));

const groupBy = (rows: Row[], key: string) => {
  const groups = new Map<number, Row[]>();
  for (const row of rows) groups.set(num(row[key]), [...(groups.get(num(row[key])) ?? []), row]);
  return groups;
};
const damageByMonster = groupBy(all("select * from monster_damage order by _id"), "monster_id");
const weaknessByMonster = groupBy(all("select * from monster_weakness order by _id"), "monster_id");
const statusByMonster = groupBy(all("select * from monster_status order by _id"), "monster_id");
const ailmentByMonster = groupBy(all("select * from monster_ailment order by _id"), "monster_id");
const habitatByMonster = groupBy(all("select * from monster_habitat order by _id"), "monster_id");

const translated = (value: string, translate: (v: string) => string | undefined, what: string): LocaleText => {
  const french = translate(value);
  if (!french) warn(`No French ${what} for "${value}"`);
  return text(value, french);
};

const monsters: Monster[] = all("select * from monsters order by _id").map((row) => {
  const id = num(row._id);
  const name = str(row.name);
  // Apex monsters are absent from monster-hunter-DB: they share the species of their base monster.
  const extra = mhdbByName.get(normalizeName(name)) ?? mhdbByName.get(normalizeName(name.replace(/^Apex /, "")));
  const game = extra?.games?.find((g) => g.game === "Monster Hunter 4 Ultimate");
  const danger = game?.danger ? Number(game.danger) : undefined;
  return {
    id,
    name: text(name, row.name_fr),
    size: str(row.class) === "Boss" ? "large" : "small",
    icon: `monsters/${iconSlug(str(row.icon_name))}`,
    ...(extra?.type ? { species: extra.type } : {}),
    ...(danger !== undefined && Number.isFinite(danger) ? { danger } : {}),
    ...(game?.info ? { notes: text(game.info) } : {}),
    ailments: (ailmentByMonster.get(id) ?? []).map((a) => translated(str(a.ailment), translateAilment, "ailment")),
    weaknesses: (weaknessByMonster.get(id) ?? []).map((w) => ({
      state: str(w.state) as Monster["weaknesses"][number]["state"],
      elements: [w.fire, w.water, w.thunder, w.ice, w.dragon, w.poison, w.paralysis, w.sleep].map(num),
      items: [w.pitfall_trap, w.shock_trap, w.flash_bomb, w.sonic_bomb, w.dung_bomb, w.meat].map(num),
    })),
    hitzones: (damageByMonster.get(id) ?? []).map((d) => ({
      part: translated(str(d.body_part), translatePart, "body part"),
      values: [d.cut, d.impact, d.shot, d.fire, d.water, d.ice, d.thunder, d.dragon, d.ko].map(num),
    })),
    status: (statusByMonster.get(id) ?? []).map((s) => ({
      status: str(s.status),
      initial: num(s.initial),
      increase: num(s.increase),
      max: num(s.max),
      duration: num(s.duration),
      damage: num(s.damage),
    })),
    habitats: (habitatByMonster.get(id) ?? []).map((h) => ({
      location: num(h.location_id),
      start: num(h.start_area),
      move: parseAreas(str(h.move_area)),
      rest: num(h.rest_area),
    })),
  };
});

const conditionNames: string[] = [];
const conditionIndex = (condition: string): number => {
  let index = conditionNames.indexOf(condition);
  if (index === -1) index = conditionNames.push(condition) - 1;
  return index;
};
const dropRows: DropRow[] = all("select * from hunting_rewards order by _id").map((row) => [
  num(row.monster_id),
  num(row.item_id),
  rank(row.rank),
  conditionIndex(str(row.condition)),
  num(row.stack_size),
  num(row.percentage),
]);
const drops: Drops = {
  conditions: conditionNames.map((c) => translated(c, translateCondition, "reward condition")),
  rows: dropRows,
};

// ---------------------------------------------------------------- quests (+ arena)

const frenchQuestsPath = join(SOURCES_DIR, "kiranico-quests-fr.json");
const frenchQuests: Record<string, { name: string; goal: string; subGoal: string }> = existsSync(frenchQuestsPath)
  ? JSON.parse(readFileSync(frenchQuestsPath, "utf8"))
  : {};
if (!existsSync(frenchQuestsPath)) warn("No French quest text: run `bun run data:kiranico` first");

const monstersByQuest = groupBy(all("select * from monster_to_quest order by _id"), "quest_id");
const prereqsByQuest = groupBy(all("select * from quest_prereqs order by _id"), "quest_id");

const quests: Quest[] = all("select * from quests order by _id")
  // 60 rows are empty placeholders (no name, goal, monster or reward): skip them.
  .filter((row) => blank(str(row.name)) !== undefined)
  .map((row) => {
    const id = num(row._id);
    const fr = frenchQuests[id];
    const subGoal = blank(str(row.sub_goal));
    const hasSubGoal = subGoal !== undefined && subGoal !== "None";
    return {
      id,
      hub: str(row.hub) as Quest["hub"],
      type: str(row.type) as Quest["type"],
      stars: num(row.stars),
      name: text(row.name, fr?.name),
      goal: text(row.goal, fr?.goal),
      ...(hasSubGoal ? { subGoal: text(subGoal, fr?.subGoal) } : {}),
      location: num(row.location_id),
      timeLimit: num(row.time_limit),
      fee: num(row.fee),
      reward: num(row.reward),
      hrp: num(row.hrp),
      subReward: num(row.sub_reward),
      subHrp: num(row.sub_hrp),
      monsters: (monstersByQuest.get(id) ?? []).map((m) => ({ id: num(m.monster_id), unstable: str(m.unstable) === "yes" })),
      prerequisites: (prereqsByQuest.get(id) ?? []).map((p) => num(p.prereq_id)),
    };
  });

const questRewards: QuestRewardRow[] = all("select * from quest_rewards order by _id")
  .filter((row) => quests.some((q) => q.id === num(row.quest_id)))
  .map((row) => [num(row.quest_id), num(row.item_id), str(row.reward_slot), num(row.percentage), num(row.stack_size)]);

for (const row of all("select * from arena_quests order by _id")) {
  const id = ARENA_ID_OFFSET + num(row._id);
  quests.push({
    id,
    hub: "Arena",
    type: "Normal",
    stars: 0,
    name: text(row.name),
    goal: text(row.goal),
    location: num(row.location_id),
    timeLimit: 0,
    fee: 0,
    reward: num(row.reward),
    hrp: 0,
    subReward: 0,
    subHrp: 0,
    monsters: [],
    prerequisites: [],
    players: num(row.num_participants),
  });
}
for (const row of all("select * from arena_rewards order by _id")) {
  questRewards.push([ARENA_ID_OFFSET + num(row.arena_id), num(row.item_id), "A", num(row.percentage), num(row.stack_size)]);
}

// ---------------------------------------------------------------- combinations, misc

const combining: CombinationRow[] = all("select * from combining order by _id").map((row) => [
  num(row.created_item_id),
  num(row.item_1_id),
  num(row.item_2_id),
  num(row.amount_made_min),
  num(row.amount_made_max),
  num(row.percentage),
]);

const misc: Misc = {
  horn: all("select * from horn_melodies order by _id").map((row) => ({
    notes: str(row.notes),
    song: str(row.song),
    effects: [row.effect1, row.effect2]
      .map((effect) => blank(str(effect)))
      .filter((effect): effect is string => effect !== undefined && effect !== "N/A")
      .map((effect) => text(effect)),
    duration: str(row.duration),
    extension: str(row.extension),
  })),
  food: all("select * from food_combos order by _id").map((row) => ({
    ingredients: [str(row.ingredient1), str(row.ingredient2)],
    cooked: str(row.cooked),
    bonus: str(row.bonus),
    skills: [row.skill1_id, row.skill2_id, row.skill3_id].map(num).filter((skill) => skill > 0),
  })),
  felyneSkills: all("select * from felyne_skills order by _id").map((row) => {
    const description = blank(str(row.description));
    return { id: num(row._id), name: text(row.skill_name), ...(description ? { description: text(description) } : {}) };
  }),
  trades: {
    veggieElder: all("select * from veggie_elder order by _id").map((row) => [
      num(row.offer_item_id),
      num(row.receive_item_id),
      num(row.quantity),
      num(row.location_id),
    ]),
    wyporium: all("select * from wyporium order by _id").map((row) => [
      num(row.item_in_id),
      num(row.item_out_id),
      num(row.unlock_quest_id),
    ]),
  },
};

// ---------------------------------------------------------------- reverse index: item usage

const usage: Record<number, ItemUsage> = {};
const addUsage = <K extends keyof ItemUsage>(itemId: number, key: K, entry: NonNullable<ItemUsage[K]>[number]) => {
  const target = (usage[itemId] ??= {});
  const list = (target[key] ??= [] as never) as NonNullable<ItemUsage[K]>[number][];
  list.push(entry);
};
for (const weapon of weapons) {
  for (const [itemId, quantity] of weapon.create) addUsage(itemId, "weapons", [weapon.id, quantity, "create"]);
  for (const [itemId, quantity] of weapon.improve) addUsage(itemId, "weapons", [weapon.id, quantity, "improve"]);
}
for (const piece of armor) for (const [itemId, quantity] of piece.materials) addUsage(itemId, "armor", [piece.id, quantity]);
for (const decoration of decorations) {
  const seen = new Set<number>();
  for (const recipe of decoration.recipes) {
    for (const [itemId, quantity] of recipe) {
      if (seen.has(itemId)) continue;
      seen.add(itemId);
      addUsage(itemId, "decorations", [decoration.id, quantity]);
    }
  }
}

// ---------------------------------------------------------------- global index

const weaponIcon = (weapon: Weapon) => `weapons/${slugify(weapon.class)}-${Math.max(1, weapon.rarity)}`;
const armorIcon = (piece: Armor) => `armor/${piece.slot}-${Math.max(1, piece.rarity)}`;
const decorationIds = new Set(decorations.map((d) => d.id));

const index: IndexEntry[] = [
  ...monsters.map((m): IndexEntry => ({ k: "monster", id: m.id, n: m.name, ic: m.icon, c: m.size })),
  ...items
    .filter((item) => !decorationIds.has(item.id))
    .map((item): IndexEntry => ({ k: "item", id: item.id, n: item.name, ic: item.icon, r: item.rarity, c: item.type })),
  ...weapons.map((w): IndexEntry => ({ k: "weapon", id: w.id, n: w.name, ic: weaponIcon(w), r: w.rarity, c: w.class })),
  ...armor.map((a): IndexEntry => ({ k: "armor", id: a.id, n: a.name, ic: armorIcon(a), r: a.rarity, c: a.slot })),
  ...decorations.map((d): IndexEntry => ({ k: "decoration", id: d.id, n: d.name, ic: d.icon, r: d.rarity, c: String(d.slots) })),
  ...skills.map((s): IndexEntry => ({ k: "skill", id: s.id, n: s.name })),
  ...quests.map((q): IndexEntry => ({ k: "quest", id: q.id, n: q.name, r: q.stars, c: q.hub })),
  ...locations.map((l): IndexEntry => ({ k: "location", id: l.id, n: l.name, ic: `${l.map}-mini` })),
].map((entry) => Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined)) as unknown as IndexEntry);

// ---------------------------------------------------------------- integrity checks

const knownItems = new Set(itemRows.map((row) => num(row._id)));
const knownMonsters = new Set(monsters.map((m) => m.id));
const knownLocations = new Set(locations.map((l) => l.id));
const knownQuests = new Set(quests.map((q) => q.id));
const knownWeapons = new Set(weapons.map((w) => w.id));
const knownTrees = new Set(skills.map((s) => s.id));
const errors: string[] = [];
const check = (ok: boolean, message: string) => {
  if (!ok) errors.push(message);
};

for (const w of weapons) {
  check(w.parent === null || knownWeapons.has(w.parent), `weapon ${w.id}: unknown parent ${w.parent}`);
  check((w.class === "Insect Glaive") === (w.kinsect !== undefined), `weapon ${w.id}: kinsect data on the wrong weapons`);
  for (const [itemId] of [...w.create, ...w.improve]) check(knownItems.has(itemId), `weapon ${w.id}: unknown item ${itemId}`);
}
for (const a of armor) {
  for (const [itemId] of a.materials) check(knownItems.has(itemId), `armor ${a.id}: unknown item ${itemId}`);
  for (const [treeId] of a.skills) check(knownTrees.has(treeId), `armor ${a.id}: unknown skill tree ${treeId}`);
}
for (const [monsterId, itemId] of drops.rows) {
  check(knownMonsters.has(monsterId) && knownItems.has(itemId), `drop ${monsterId}/${itemId}: dangling reference`);
}
for (const [itemId, locationId] of gathering) {
  check(knownItems.has(itemId) && knownLocations.has(locationId), `gathering ${itemId}/${locationId}: dangling reference`);
}
for (const [questId, itemId] of questRewards) {
  check(knownQuests.has(questId) && knownItems.has(itemId), `quest reward ${questId}/${itemId}: dangling reference`);
}
for (const q of quests) {
  check(q.location === 0 || knownLocations.has(q.location), `quest ${q.id}: unknown location ${q.location}`);
  for (const m of q.monsters) check(knownMonsters.has(m.id), `quest ${q.id}: unknown monster ${m.id}`);
}
for (const row of combining) for (const id of row.slice(0, 3)) check(knownItems.has(id), `combination: unknown item ${id}`);

if (errors.length > 0) {
  console.error(errors.slice(0, 30).join("\n"));
  throw new Error(`${errors.length} integrity errors, nothing written`);
}

// ---------------------------------------------------------------- write

const meta: Meta = {
  version: 1,
  source: { ...SOURCE, dbSha256: sha256(readFileSync(DB_PATH)) },
  counts: {
    monsters: monsters.length,
    items: items.length - decorations.length,
    weapons: weapons.length,
    armor: armor.length,
    decorations: decorations.length,
    skills: skills.length,
    quests: quests.length,
    locations: locations.length,
    combinations: combining.length,
  },
};

const files: Record<string, unknown> = {
  meta,
  index,
  items,
  monsters,
  drops,
  gathering,
  locations,
  quests,
  "quest-rewards": questRewards,
  combining,
  weapons,
  armor,
  decorations,
  skills,
  usage,
  misc,
};

mkdirSync(DATA_OUT_DIR, { recursive: true });
let totalBytes = 0;
for (const [name, content] of Object.entries(files)) {
  const json = `${JSON.stringify(content)}\n`;
  totalBytes += Buffer.byteLength(json);
  writeFileSync(join(DATA_OUT_DIR, `${name}.json`), json);
  console.log(`${name}.json`.padEnd(22), `${(Buffer.byteLength(json) / 1024).toFixed(0)} KB`);
}
console.log(`Total ${(totalBytes / 1024).toFixed(0)} KB`);

const uniqueWarnings = [...new Set(warnings)];
if (uniqueWarnings.length > 0) console.warn(`\n${uniqueWarnings.length} warnings:\n${uniqueWarnings.join("\n")}`);
