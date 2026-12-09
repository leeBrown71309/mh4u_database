/**
 * Armor set builder model: what a build contains, how it is written in the URL, and the skill
 * totals it gives. Pure functions only, so the rules of the game are tested apart from the UI.
 */
import type { Armor, ArmorSlot, Decoration, Skill, SkillPoints, SkillTree, Weapon } from "@/data/schema";

export const ARMOR_SLOT_ORDER: ArmorSlot[] = ["head", "body", "arms", "waist", "legs"];

/** Every piece that can hold decorations, in the in-game equipment order. */
export const GEAR_SLOTS = ["weapon", ...ARMOR_SLOT_ORDER, "talisman"] as const;
export type GearSlot = (typeof GEAR_SLOTS)[number];

export type BuildHunter = "blade" | "gunner";

/** "Torso Up" tree: such a piece repeats the points of the body piece instead of giving its own. */
export const TORSO_UP_TREE_ID = 1;

export const MAX_SLOTS = 3;
export const TALISMAN_SKILL_COUNT = 2;
/** Widest talisman skill values found in the game, used to clamp what the user types. */
export const TALISMAN_MIN_POINTS = -10;
export const TALISMAN_MAX_POINTS = 15;

export interface Talisman {
  slots: number;
  /** Up to two [skillTreeId, points], points never 0 */
  skills: SkillPoints[];
}

export interface Build {
  /** Explicit choice; a selected weapon decides it instead (bows and bowguns are gunner gear). */
  hunter: BuildHunter;
  weaponId: number | null;
  /** Slots of the weapon when none is selected: players often only know "a 2-slot weapon". */
  weaponSlots: number;
  armor: Partial<Record<ArmorSlot, number>>;
  talisman: Talisman;
  /** Decoration ids set in each piece */
  decorations: Partial<Record<GearSlot, number[]>>;
}

export const EMPTY_BUILD: Build = {
  hunter: "blade",
  weaponId: null,
  weaponSlots: 0,
  armor: {},
  talisman: { slots: 0, skills: [] },
  decorations: {},
};

/* ------------------------------------------------------------------ URL format */

/**
 * Query parameters of a build. Short and readable, so a shared link stays short too:
 * `?w=12&head=1914&t=2_33_5_112_-3&j_head=1572.1572`.
 */
const PARAM = {
  hunter: "hunter",
  weapon: "w",
  weaponSlots: "ws",
  talisman: "t",
} as const;
const decorationParam = (slot: GearSlot) => `j_${slot}`;

/** Every parameter a build can write, so a change can clear the ones it no longer uses. */
export const BUILD_PARAMS: string[] = [
  ...Object.values(PARAM),
  ...ARMOR_SLOT_ORDER,
  ...GEAR_SLOTS.map(decorationParam),
];

function parseId(raw: string | null): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  return Number(raw);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Talisman as one URL value, `slots_tree_points_tree_points`; `null` for a blank talisman. */
export function formatTalisman({ slots, skills }: Talisman): string | null {
  return slots > 0 || skills.length > 0 ? [slots, ...skills.flat()].join("_") : null;
}

export function parseTalisman(raw: string | null): Talisman {
  if (!raw) return { slots: 0, skills: [] };
  const [slotsPart = Number.NaN, ...rest] = raw.split("_").map(Number);
  const skills: SkillPoints[] = [];
  for (let index = 0; index + 1 < rest.length && skills.length < TALISMAN_SKILL_COUNT; index += 2) {
    const treeId = rest[index] ?? Number.NaN;
    const points = rest[index + 1] ?? Number.NaN;
    if (!Number.isInteger(treeId) || !Number.isInteger(points) || points === 0) continue;
    skills.push([treeId, clamp(points, TALISMAN_MIN_POINTS, TALISMAN_MAX_POINTS)]);
  }
  return { slots: Number.isInteger(slotsPart) ? clamp(slotsPart, 0, MAX_SLOTS) : 0, skills };
}

/** Reads a build from the query string. Unknown or malformed values are dropped, never thrown. */
export function parseBuild(params: URLSearchParams): Build {
  const armor: Build["armor"] = {};
  for (const slot of ARMOR_SLOT_ORDER) {
    const id = parseId(params.get(slot));
    if (id !== null) armor[slot] = id;
  }
  const decorations: Build["decorations"] = {};
  for (const slot of GEAR_SLOTS) {
    const ids = (params.get(decorationParam(slot)) ?? "")
      .split(".")
      .map(parseId)
      .filter((id): id is number => id !== null);
    if (ids.length > 0) decorations[slot] = ids;
  }
  const weaponSlots = Number(params.get(PARAM.weaponSlots));
  return {
    hunter: params.get(PARAM.hunter) === "gunner" ? "gunner" : "blade",
    weaponId: parseId(params.get(PARAM.weapon)),
    weaponSlots: Number.isInteger(weaponSlots) ? clamp(weaponSlots, 0, MAX_SLOTS) : 0,
    armor,
    talisman: parseTalisman(params.get(PARAM.talisman)),
    decorations,
  };
}

/** Writes a build as query parameters; `null` removes a parameter the build no longer uses. */
export function serializeBuild(build: Build): Record<string, string | null> {
  const result: Record<string, string | null> = Object.fromEntries(BUILD_PARAMS.map((key) => [key, null]));
  if (build.hunter === "gunner") result[PARAM.hunter] = "gunner";
  if (build.weaponId !== null) result[PARAM.weapon] = String(build.weaponId);
  else if (build.weaponSlots > 0) result[PARAM.weaponSlots] = String(build.weaponSlots);
  for (const slot of ARMOR_SLOT_ORDER) {
    const id = build.armor[slot];
    if (id !== undefined) result[slot] = String(id);
  }
  result[PARAM.talisman] = formatTalisman(build.talisman);
  for (const slot of GEAR_SLOTS) {
    const ids = build.decorations[slot];
    if (ids && ids.length > 0) result[decorationParam(slot)] = ids.join(".");
  }
  return result;
}

export function hasBuildParams(params: URLSearchParams): boolean {
  return BUILD_PARAMS.some((key) => params.has(key));
}

/* ------------------------------------------------------------------ resolving against the data */

export interface BuildData {
  weapons: Map<number, Weapon>;
  armor: Map<number, Armor>;
  decorations: Map<number, Decoration>;
}

/** One piece of the build with what it brings: own slots and points, and its decorations. */
export interface ResolvedPiece {
  slot: GearSlot;
  slots: number;
  skills: SkillPoints[];
  decorations: Decoration[];
  weapon?: Weapon;
  armor?: Armor;
}

/** The piece of a slot. `resolveBuild` always returns every slot, so a miss is a programming error. */
export function pieceAt(pieces: ResolvedPiece[], slot: GearSlot): ResolvedPiece {
  const piece = pieces.find((candidate) => candidate.slot === slot);
  if (!piece) throw new Error(`The build has no ${slot} piece.`);
  return piece;
}

export function usedSlots(decorations: Decoration[]): number {
  return decorations.reduce((total, decoration) => total + decoration.slots, 0);
}

/** The hunter type of the build: a selected weapon wins over the explicit choice. */
export function buildHunter(build: Build, data: BuildData, isGunnerWeapon: (weapon: Weapon) => boolean): BuildHunter {
  const weapon = build.weaponId === null ? undefined : data.weapons.get(build.weaponId);
  if (weapon) return isGunnerWeapon(weapon) ? "gunner" : "blade";
  return build.hunter;
}

/**
 * Resolves ids into data and drops what cannot be worn: unknown ids, and decorations that no longer
 * fit (a piece swapped for one with fewer slots). Decorations are kept in order until one overflows.
 */
export function resolveBuild(build: Build, data: BuildData): ResolvedPiece[] {
  const fitDecorations = (slot: GearSlot, capacity: number): Decoration[] => {
    const fitted: Decoration[] = [];
    let free = capacity;
    for (const id of build.decorations[slot] ?? []) {
      const decoration = data.decorations.get(id);
      if (!decoration || decoration.slots > free) continue;
      fitted.push(decoration);
      free -= decoration.slots;
    }
    return fitted;
  };

  const pieces: ResolvedPiece[] = [];
  const weapon = build.weaponId === null ? undefined : data.weapons.get(build.weaponId);
  const weaponSlots = weapon ? weapon.slots : build.weaponSlots;
  pieces.push({ slot: "weapon", slots: weaponSlots, skills: [], decorations: fitDecorations("weapon", weaponSlots), weapon });

  for (const slot of ARMOR_SLOT_ORDER) {
    const id = build.armor[slot];
    const armor = id === undefined ? undefined : data.armor.get(id);
    // A piece saved for another slot (edited link) is ignored rather than worn in the wrong place.
    const worn = armor?.slot === slot ? armor : undefined;
    const slots = worn?.slots ?? 0;
    pieces.push({ slot, slots, skills: worn?.skills ?? [], decorations: fitDecorations(slot, slots), armor: worn });
  }

  const { talisman } = build;
  pieces.push({
    slot: "talisman",
    slots: talisman.slots,
    skills: talisman.skills,
    decorations: fitDecorations("talisman", talisman.slots),
  });
  return pieces;
}

/** Blademaster and gunner armor cannot be mixed: switching type removes the pieces of the other one. */
export function withHunter(build: Build, hunter: BuildHunter, data: BuildData): Build {
  const armor: Build["armor"] = {};
  for (const slot of ARMOR_SLOT_ORDER) {
    const id = build.armor[slot];
    const piece = id === undefined ? undefined : data.armor.get(id);
    if (id !== undefined && (piece?.hunter === "both" || piece?.hunter === hunter)) armor[slot] = id;
  }
  return { ...build, hunter, armor };
}

/** Normalized build: the URL is rewritten with this, so what is shared is what is shown. */
export function cleanBuild(build: Build, pieces: ResolvedPiece[]): Build {
  const decorations: Build["decorations"] = {};
  const armor: Build["armor"] = {};
  for (const piece of pieces) {
    if (piece.decorations.length > 0) decorations[piece.slot] = piece.decorations.map((decoration) => decoration.id);
    if (piece.armor) armor[piece.armor.slot] = piece.armor.id;
  }
  const weaponId = pieceAt(pieces, "weapon").weapon?.id ?? null;
  return { ...build, weaponId, weaponSlots: weaponId === null ? build.weaponSlots : 0, armor, decorations };
}

/* ------------------------------------------------------------------ skill points */

/** Points one piece gives, decorations included. */
export function piecePoints(piece: ResolvedPiece): Map<number, number> {
  const points = new Map<number, number>();
  const add = ([treeId, value]: SkillPoints) => points.set(treeId, (points.get(treeId) ?? 0) + value);
  piece.skills.forEach(add);
  piece.decorations.forEach((decoration) => decoration.skills.forEach(add));
  return points;
}

export interface SkillTotals {
  /** Points per tree and per piece, in `GEAR_SLOTS` order; Torso Up copies are on the piece that has it. */
  bySlot: Map<number, Map<GearSlot, number>>;
  total: Map<number, number>;
}

/**
 * Sums the points of every piece. A piece with Torso Up gives the body piece's points (its
 * decorations included) once more, instead of its own: that is how the game counts it.
 */
export function computeSkillTotals(pieces: ResolvedPiece[]): SkillTotals {
  const bySlot = new Map<number, Map<GearSlot, number>>();
  const total = new Map<number, number>();
  const add = (treeId: number, slot: GearSlot, value: number) => {
    if (treeId === TORSO_UP_TREE_ID || value === 0) return;
    const row = bySlot.get(treeId) ?? new Map<GearSlot, number>();
    row.set(slot, (row.get(slot) ?? 0) + value);
    bySlot.set(treeId, row);
    total.set(treeId, (total.get(treeId) ?? 0) + value);
  };

  const body = pieces.find((piece) => piece.slot === "body");
  const bodyPoints = body ? piecePoints(body) : new Map<number, number>();
  for (const piece of pieces) {
    const points = piecePoints(piece);
    if (piece.slot !== "body" && points.has(TORSO_UP_TREE_ID)) {
      bodyPoints.forEach((value, treeId) => add(treeId, piece.slot, value));
    }
    points.forEach((value, treeId) => add(treeId, piece.slot, value));
  }
  return { bySlot, total };
}

/**
 * Skill of a tree active at this total: the highest positive threshold reached, or the strongest
 * negative one reached. Nothing between the two lowest thresholds.
 */
export function activeSkill(tree: SkillTree, total: number): Skill | undefined {
  if (total === 0) return undefined;
  const reached = tree.skills.filter((skill) =>
    total > 0 ? skill.points > 0 && skill.points <= total : skill.points < 0 && skill.points >= total,
  );
  return reached.sort((a, b) => Math.abs(b.points) - Math.abs(a.points))[0];
}

/** Next positive skill of the tree and the points still missing, to guide the next decoration. */
export function nextSkill(tree: SkillTree, total: number): { skill: Skill; missing: number } | undefined {
  const next = tree.skills.filter((skill) => skill.points > 0 && skill.points > total).sort((a, b) => a.points - b.points)[0];
  return next ? { skill: next, missing: next.points - total } : undefined;
}

/* ------------------------------------------------------------------ defense */

export interface DefenseSummary {
  base: number;
  max: number;
  /** fire, water, thunder, ice, dragon */
  resistances: number[];
}

export function computeDefense(pieces: ResolvedPiece[]): DefenseSummary {
  const summary: DefenseSummary = { base: 0, max: 0, resistances: [0, 0, 0, 0, 0] };
  for (const piece of pieces) {
    if (piece.weapon) {
      summary.base += piece.weapon.defense;
      summary.max += piece.weapon.defense;
    }
    if (piece.armor) {
      summary.base += piece.armor.defense;
      summary.max += piece.armor.maxDefense ?? piece.armor.defense;
      piece.armor.resistances.forEach((value, index) => {
        summary.resistances[index] = (summary.resistances[index] ?? 0) + value;
      });
    }
  }
  return summary;
}
