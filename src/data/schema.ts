/**
 * Shape of the generated files in `public/data/`. Shared by the data pipeline (writer) and the app (reader).
 *
 * Conventions:
 * - Ids are the source database `_id` values, so links stay stable between data releases.
 * - Text shown to players is a `LocaleText`. `fr` is omitted when no French source exists; the app then
 *   falls back to English and marks it.
 * - High-volume relations are stored as tuples to keep the files small; their field order is documented here.
 */

export interface LocaleText {
  en: string;
  fr?: string;
}

export type Rank = "LR" | "HR" | "G";
export type HunterType = "blade" | "gunner" | "both";
export type ArmorSlot = "head" | "body" | "arms" | "waist" | "legs";
export type QuestHub = "Caravan" | "Guild" | "Event" | "Arena";

export type WeaponClass =
  | "Great Sword"
  | "Long Sword"
  | "Sword and Shield"
  | "Dual Blades"
  | "Hammer"
  | "Hunting Horn"
  | "Lance"
  | "Gunlance"
  | "Switch Axe"
  | "Charge Blade"
  | "Insect Glaive"
  | "Light Bowgun"
  | "Heavy Bowgun"
  | "Bow";

/** [itemId, quantity] */
export type Material = [number, number];
/** [skillTreeId, points] (points can be negative) */
export type SkillPoints = [number, number];

export interface Meta {
  version: number;
  source: { url: string; commit: string; dbSha256: string };
  counts: Record<string, number>;
}

/** Entry of the global index: names and icons of every entity, used for search and for links. */
export interface IndexEntry {
  /** Entity kind */
  k: EntityKind;
  id: number;
  n: LocaleText;
  /** Icon path relative to `img/`, without extension */
  ic?: string;
  /** Rarity (items, gear) or stars (quests) */
  r?: number;
  /** Short category key: item type, weapon class, armor slot, quest hub, monster size */
  c?: string;
}

export type EntityKind = "monster" | "item" | "weapon" | "armor" | "decoration" | "skill" | "quest" | "location";

export interface Item {
  id: number;
  name: LocaleText;
  type: string;
  rarity: number;
  carry: number;
  buy: number;
  sell: number;
  icon?: string;
  description?: LocaleText;
}

export interface Weakness {
  state: "Normal" | "Enraged" | "Charged";
  /** 0 to 3 stars, in this order: fire, water, thunder, ice, dragon, poison, paralysis, sleep */
  elements: number[];
  /** Effectiveness 0 to 3, in this order: pitfall, shock, flash, sonic, dung, meat */
  items: number[];
}

export interface Hitzone {
  part: LocaleText;
  /** cut, impact, shot, fire, water, ice, thunder, dragon, ko (-1 = not applicable) */
  values: number[];
}

export interface StatusThreshold {
  status: string;
  initial: number;
  increase: number;
  max: number;
  duration: number;
  damage: number;
}

export interface Habitat {
  location: number;
  start: number;
  move: number[];
  rest: number;
}

export interface Monster {
  id: number;
  name: LocaleText;
  size: "large" | "small";
  icon: string;
  species?: string;
  danger?: number;
  notes?: LocaleText;
  ailments: LocaleText[];
  weaknesses: Weakness[];
  hitzones: Hitzone[];
  status: StatusThreshold[];
  habitats: Habitat[];
}

/** [monsterId, itemId, rank, conditionIndex, stackSize, percentage] */
export type DropRow = [number, number, Rank, number, number, number];

export interface Drops {
  conditions: LocaleText[];
  rows: DropRow[];
}

/** [itemId, locationId, rank, area, site, quantity, percentage] */
export type GatheringRow = [number, number, Rank, string, string, number, number];

export interface Location {
  id: number;
  name: LocaleText;
  map: string;
}

export interface Quest {
  id: number;
  hub: QuestHub;
  type: "Key" | "Normal" | "Urgent";
  stars: number;
  name: LocaleText;
  goal: LocaleText;
  subGoal?: LocaleText;
  location: number;
  timeLimit: number;
  fee: number;
  reward: number;
  hrp: number;
  subReward: number;
  subHrp: number;
  monsters: { id: number; unstable: boolean }[];
  prerequisites: number[];
  /** Arena quests only: number of hunters */
  players?: number;
}

/** Arena quests share the quest list; their ids are offset so they never collide with regular quests. */
export const ARENA_ID_OFFSET = 10000;

/** [questId, itemId, slot ("A" | "B" | "Sub"), percentage, stackSize] */
export type QuestRewardRow = [number, number, string, number, number];

/** [createdItemId, item1Id, item2Id, amountMin, amountMax, percentage] */
export type CombinationRow = [number, number, number, number, number, number];

export interface Ammo {
  name: string;
  count: number;
  /** The source marks some ammo with "*"; kept as-is. */
  marked: boolean;
}

/** Attack type of the kinsect an Insect Glaive carries. */
export type KinsectType = "Blunt" | "Cutting";

export interface Weapon {
  id: number;
  name: LocaleText;
  class: WeaponClass;
  rarity: number;
  parent: number | null;
  final: boolean;
  attack: number;
  element?: [string, number];
  element2?: [string, number];
  awaken?: [string, number];
  /** Affinity in %, two values when it varies (Chaotic Gore Magala weapons) */
  affinity: number[];
  defense: number;
  /** [base, sharpness+1], 7 segments each: red, orange, yellow, green, blue, white, purple */
  sharpness?: [number[], number[]];
  slots: number;
  hornNotes?: string;
  shelling?: string;
  phial?: string;
  /** Insect Glaive: kinsect type and the [lowest, highest] kinsect level it reaches */
  kinsect?: { type: KinsectType; levels: [number, number] };
  charges?: string[];
  coatings?: string[];
  recoil?: string;
  reload?: string;
  rapidFire?: string;
  deviation?: string;
  ammo?: Ammo[];
  specialAmmo?: string[];
  create: Material[];
  improve: Material[];
  createCost?: number;
  upgradeCost?: number;
}

export interface Armor {
  id: number;
  name: LocaleText;
  slot: ArmorSlot;
  hunter: HunterType;
  gender: "male" | "female" | "both";
  rarity: number;
  defense: number;
  maxDefense?: number;
  /** fire, water, thunder, ice, dragon */
  resistances: number[];
  slots: number;
  skills: SkillPoints[];
  materials: Material[];
  price: number;
}

export interface Decoration {
  id: number;
  name: LocaleText;
  rarity: number;
  slots: number;
  icon?: string;
  skills: SkillPoints[];
  /** Alternative recipes (the game offers up to two) */
  recipes: Material[][];
}

export interface Skill {
  points: number;
  name: LocaleText;
  description?: LocaleText;
}

export interface SkillTree {
  id: number;
  name: LocaleText;
  skills: Skill[];
}

export interface HornMelody {
  notes: string;
  song: string;
  effects: LocaleText[];
  duration: string;
  extension: string;
}

export interface FoodCombo {
  ingredients: [string, string];
  cooked: string;
  bonus: string;
  skills: number[];
}

export interface FelyneSkill {
  id: number;
  name: LocaleText;
  description?: LocaleText;
}

export interface Trades {
  /** [offeredItemId, receivedItemId, quantity, locationId] */
  veggieElder: [number, number, number, number][];
  /** [receivedItemId, handedInItemId, unlockQuestId | 0] (direction verified by MH4U Set Builder) */
  wyporium: [number, number, number][];
}

/** Reverse index: where an item is used as a crafting material. */
export interface ItemUsage {
  /** [weaponId, quantity, "create" | "improve"] */
  weapons?: [number, number, "create" | "improve"][];
  /** [armorId, quantity] */
  armor?: [number, number][];
  /** [decorationId, quantity] */
  decorations?: [number, number][];
}

export interface Misc {
  horn: HornMelody[];
  food: FoodCombo[];
  felyneSkills: FelyneSkill[];
  trades: Trades;
}
