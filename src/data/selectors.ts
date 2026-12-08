/** Lookup structures derived once from the raw data files. */
import { derived } from "./store";
import type {
  CombinationRow,
  Drops,
  DropRow,
  EntityKind,
  GatheringRow,
  IndexEntry,
  Quest,
  QuestRewardRow,
  Weapon,
} from "./schema";

const idMaps = new WeakMap<object, Map<number, unknown>>();

/** Id lookup map of a dataset, built once per dataset. */
export function byId<T extends { id: number }>(list: T[]): Map<number, T> {
  let map = idMaps.get(list) as Map<number, T> | undefined;
  if (!map) {
    map = new Map(list.map((entry) => [entry.id, entry]));
    idMaps.set(list, map);
  }
  return map;
}

function groupRows<T extends unknown[]>(rows: T[], column: number): Map<number, T[]> {
  const groups = new Map<number, T[]>();
  for (const row of rows) {
    const key = row[column] as number;
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return groups;
}

export const indexByKind = derived((index: IndexEntry[]) => {
  const maps = new Map<EntityKind, Map<number, IndexEntry>>();
  for (const entry of index) {
    let map = maps.get(entry.k);
    if (!map) maps.set(entry.k, (map = new Map()));
    map.set(entry.id, entry);
  }
  return maps;
});

export const dropsByMonster = derived((drops: Drops) => groupRows<DropRow>(drops.rows, 0));
export const dropsByItem = derived((drops: Drops) => groupRows<DropRow>(drops.rows, 1));
export const gatheringByItem = derived((rows: GatheringRow[]) => groupRows(rows, 0));
export const gatheringByLocation = derived((rows: GatheringRow[]) => groupRows(rows, 1));
export const rewardsByQuest = derived((rows: QuestRewardRow[]) => groupRows(rows, 0));
export const rewardsByItem = derived((rows: QuestRewardRow[]) => groupRows(rows, 1));
export const combinationsByResult = derived((rows: CombinationRow[]) => groupRows(rows, 0));

export const combinationsByIngredient = derived((rows: CombinationRow[]) => {
  const groups = new Map<number, CombinationRow[]>();
  for (const row of rows) {
    for (const id of new Set([row[1], row[2]])) groups.set(id, [...(groups.get(id) ?? []), row]);
  }
  return groups;
});

export const questsByMonster = derived((quests: Quest[]) => {
  const groups = new Map<number, Quest[]>();
  for (const quest of quests) {
    for (const monster of quest.monsters) groups.set(monster.id, [...(groups.get(monster.id) ?? []), quest]);
  }
  return groups;
});

/** Quests that a quest unlocks (reverse of prerequisites). */
export const questUnlocks = derived((quests: Quest[]) => {
  const groups = new Map<number, Quest[]>();
  for (const quest of quests) {
    for (const prerequisite of quest.prerequisites) {
      groups.set(prerequisite, [...(groups.get(prerequisite) ?? []), quest]);
    }
  }
  return groups;
});

export const weaponChildren = derived((weapons: Weapon[]) => {
  const groups = new Map<number, Weapon[]>();
  for (const weapon of weapons) {
    if (weapon.parent !== null) groups.set(weapon.parent, [...(groups.get(weapon.parent) ?? []), weapon]);
  }
  return groups;
});

export interface WeaponTreeRow {
  weapon: Weapon;
  depth: number;
}

/**
 * Flattens the upgrade trees of one weapon class in display order: each root, then its upgrades,
 * depth-first, so a list can show the tree with indentation.
 */
export const weaponTrees = derived((weapons: Weapon[]) => {
  const children = weaponChildren(weapons);
  const byClass = new Map<string, WeaponTreeRow[]>();
  const visit = (weapon: Weapon, depth: number, rows: WeaponTreeRow[], seen: Set<number>) => {
    if (seen.has(weapon.id)) return;
    seen.add(weapon.id);
    rows.push({ weapon, depth });
    for (const child of children.get(weapon.id) ?? []) visit(child, depth + 1, rows, seen);
  };
  const ids = new Set(weapons.map((weapon) => weapon.id));
  for (const weapon of weapons) {
    if (weapon.parent !== null && ids.has(weapon.parent)) continue;
    const rows = byClass.get(weapon.class) ?? [];
    visit(weapon, 0, rows, new Set());
    byClass.set(weapon.class, rows);
  }
  return byClass;
});
