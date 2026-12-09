/**
 * Armor set search: finds the armor pieces and decorations that activate the skills a player wants.
 *
 * The search space is huge (hundreds of pieces per slot, each with many ways to fill its slots), so
 * it is reduced before any combination is tried:
 * 1. Only the wanted skill trees count. A piece becomes a short vector of points in those trees.
 * 2. Pieces with the same vector and slots are merged (the best defense is kept), and a piece that
 *    another one beats on every wanted tree and on slots is dropped: it can never do better.
 * 3. Decorations are placed piece by piece (a decoration never spans two pieces), so each piece
 *    becomes a few "options" (piece + decorations in its own slots), again keeping only the options
 *    no other option beats.
 * 4. Combinations are explored depth first, body first (Torso Up pieces copy it), and a branch is
 *    cut as soon as even the best remaining options could not reach a wanted skill.
 *
 * Pure and synchronous: it runs in a web worker so the page stays responsive, and in unit tests.
 */
import type { ArmorSlot, SkillPoints } from "@/data/schema";
import { ARMOR_SLOT_ORDER, type GearSlot, type Talisman } from "./build";

export interface SearchPiece {
  id: number;
  slot: ArmorSlot;
  slots: number;
  skills: SkillPoints[];
  /** Defense after full upgrade, used to rank equivalent pieces and results */
  defense: number;
  torsoUp: boolean;
}

export interface SearchJewel {
  id: number;
  slots: number;
  skills: SkillPoints[];
}

export interface SearchInput {
  /** [skillTreeId, points needed] */
  required: SkillPoints[];
  pieces: SearchPiece[];
  jewels: SearchJewel[];
  weaponSlots: number;
  talisman: Talisman;
  /** Highest negative threshold of each tree: a total at or below it activates a penalty skill. */
  penaltyThresholds: Record<number, number>;
  avoidPenalties: boolean;
  /** Stop after this many sets */
  limit: number;
  /** Stop after trying this many partial combinations, to bound the time on very open searches */
  nodeBudget: number;
  /** Stop after this long, whatever is left: a phone must never search for minutes */
  timeBudgetMs: number;
}

export interface SetResult {
  armor: Partial<Record<ArmorSlot, number>>;
  decorations: Partial<Record<GearSlot, number[]>>;
  defense: number;
  /** Trees whose penalty skill is active */
  penalties: number[];
}

export interface SearchOutcome {
  results: SetResult[];
  /** False when the limit or the node budget stopped the search before every combination was tried */
  exhaustive: boolean;
  nodes: number;
}

export type SearchProgress = (done: number, found: number) => void;

type Vector = number[];

interface Fill {
  vector: Vector;
  jewels: number[];
}

interface Option {
  vector: Vector;
  piece: SearchPiece | null;
  jewels: number[];
  torsoUp: boolean;
  defense: number;
}

/* ------------------------------------------------------------------ vectors */

function makeVector(skills: SkillPoints[], treeIndex: Map<number, number>, size: number): Vector {
  const vector = new Array<number>(size).fill(0);
  for (const [treeId, points] of skills) {
    const index = treeIndex.get(treeId);
    if (index !== undefined) vector[index] = (vector[index] ?? 0) + points;
  }
  return vector;
}

function addVectors(a: Vector, b: Vector): Vector {
  return a.map((value, index) => value + (b[index] ?? 0));
}

function dominates(a: Vector, b: Vector): boolean {
  return a.every((value, index) => value >= (b[index] ?? 0));
}

const vectorSum = (vector: Vector) => vector.reduce((total, value) => total + value, 0);

/**
 * Keeps the items no other item beats on every component. Items are tried strongest first, so an
 * item equal to a kept one is dropped too (the order decides which of the equals stays).
 */
export function paretoFront<T>(items: T[], vectorOf: (item: T) => Vector, preferred: (a: T, b: T) => number): T[] {
  const sorted = [...items].sort((a, b) => vectorSum(vectorOf(b)) - vectorSum(vectorOf(a)) || preferred(a, b));
  const kept: T[] = [];
  for (const item of sorted) {
    const vector = vectorOf(item);
    if (!kept.some((other) => dominates(vectorOf(other), vector))) kept.push(item);
  }
  return kept;
}

/* ------------------------------------------------------------------ decorations */

/** Every useful way to fill 0 to 3 slots, indexed by capacity. */
function buildFills(jewels: SearchJewel[], treeIndex: Map<number, number>, size: number): Fill[][] {
  // A decoration matters only if it gives points to a wanted tree; among those, one beaten by
  // another of the same size or smaller is never needed.
  const useful = paretoFront(
    jewels
      .map((jewel) => ({ jewel, vector: makeVector(jewel.skills, treeIndex, size) }))
      .filter(({ vector }) => vector.some((value) => value > 0)),
    ({ jewel, vector }) => [...vector, -jewel.slots],
    (a, b) => a.jewel.slots - b.jewel.slots,
  );

  const fills: Fill[][] = [[], [], [], []];
  const visit = (start: number, used: number, vector: Vector, ids: number[]) => {
    for (let capacity = used; capacity <= 3; capacity += 1) fills[capacity]?.push({ vector, jewels: ids });
    for (let index = start; index < useful.length; index += 1) {
      const candidate = useful[index];
      if (!candidate || used + candidate.jewel.slots > 3) continue;
      visit(index, used + candidate.jewel.slots, addVectors(vector, candidate.vector), [...ids, candidate.jewel.id]);
    }
  };
  visit(0, 0, new Array<number>(size).fill(0), []);
  return fills.map((list) => paretoFront(list, (fill) => fill.vector, (a, b) => a.jewels.length - b.jewels.length));
}

/* ------------------------------------------------------------------ armor options */

function slotOptions(
  pieces: SearchPiece[],
  fills: Fill[][],
  treeIndex: Map<number, number>,
  size: number,
): Option[] {
  const preferDefense = (a: { defense: number }, b: { defense: number }) => b.defense - a.defense;
  const withVectors = pieces.map((piece) => ({
    piece,
    defense: piece.defense,
    vector: makeVector(piece.skills, treeIndex, size),
  }));

  const options: Option[] = [];
  for (const torsoUp of [false, true]) {
    // Points, slots and defense together: more slots can always hold more decorations, and a
    // piece with fewer points but more defense stays, so the results are not all glass cannons.
    const kept = paretoFront(
      withVectors.filter((entry) => entry.piece.torsoUp === torsoUp),
      (entry) => [...entry.vector, entry.piece.slots, entry.defense],
      preferDefense,
    );
    const group: Option[] = kept.flatMap((entry) =>
      (fills[entry.piece.slots] ?? fills[0] ?? []).map((fill) => ({
        vector: addVectors(entry.vector, fill.vector),
        piece: entry.piece,
        jewels: fill.jewels,
        torsoUp,
        defense: entry.defense,
      })),
    );
    if (!torsoUp) {
      // Wearing nothing in a slot is allowed: it can beat pieces with penalties in wanted trees.
      group.push({ vector: new Array<number>(size).fill(0), piece: null, jewels: [], torsoUp: false, defense: 0 });
    }
    options.push(...paretoFront(group, (option) => [...option.vector, option.defense], preferDefense));
  }
  return options;
}

/* ------------------------------------------------------------------ reachable points */

/** Points the remaining slots can add together; `torso` counts the Torso Up pieces among them. */
interface Suffix {
  vector: Vector;
  torso: number;
}

/** Most Torso Up pieces a set can wear: every slot but the body. */
const MAX_TORSO_COPIES = ARMOR_SLOT_ORDER.length - 1;

/**
 * Highest useful total of the remaining slots, by depth and number of Torso Up pieces among them.
 * Past `need - worst the pieces already chosen can bring` (the body counting once more per Torso Up
 * piece), any total reaches the goal: higher ones are capped, so sums that differ only above the
 * goal merge and the lists stay short. Only the slots before a depth matter, not the ones after.
 */
function pointCaps(need: Vector, bodyOptions: Option[], later: Option[][]): Vector[][] {
  const lowest = (options: Option[]) =>
    need.map((_, index) => options.reduce((low, option) => Math.min(low, option.vector[index] ?? 0), 0));
  const bodyLow = lowest(bodyOptions);
  const caps: Vector[][] = [];
  let prefixLow = need.map(() => 0);
  for (let depth = 0; depth <= later.length; depth += 1) {
    const low = prefixLow;
    caps[depth] = Array.from({ length: MAX_TORSO_COPIES + 1 }, (_, torso) =>
      need.map((needed, index) => needed - ((bodyLow[index] ?? 0) * (1 + torso) + (low[index] ?? 0))),
    );
    prefixLow = addVectors(prefixLow, lowest(later[depth] ?? []));
  }
  return caps;
}

/**
 * Longest list of reachable sums kept per depth. Past it the sums are rounded up (see below): the
 * test then lets a few hopeless branches through, but each test stays cheap.
 */
const MAX_SUFFIXES = 3000;

/** Rounds each value up to a multiple of `step`. Rounding up only ever widens what looks reachable. */
function roundUp(vector: Vector, step: number): Vector {
  return step === 1 ? vector : vector.map((value) => Math.ceil(value / step) * step);
}

function suffixFront(suffixes: Suffix[], step = 1): Suffix[] {
  // Same number of Torso Up pieces only: more copies of the body help or hurt depending on it.
  const front: Suffix[] = [];
  for (let torso = 0; torso <= MAX_TORSO_COPIES; torso += 1) {
    const unique = new Map<string, Suffix>();
    for (const suffix of suffixes) {
      if (suffix.torso !== torso) continue;
      const vector = roundUp(suffix.vector, step);
      unique.set(vector.join(","), { vector, torso });
    }
    front.push(...paretoFront([...unique.values()], (suffix) => suffix.vector, () => 0));
  }
  return front;
}

/**
 * For each depth, every best combination of the slots from that depth to the end. Built backwards,
 * one slot at a time, on points only (defense does not matter to know if a branch can succeed).
 * Every stored sum is at least as good as the real ones it stands for, so the test built on it
 * never cuts a branch that could succeed.
 */
function buildSuffixes(slots: Option[][], caps: Vector[][], size: number): Suffix[][] {
  const zero = new Array<number>(size).fill(0);
  const suffixes: Suffix[][] = new Array<Suffix[]>(slots.length + 1);
  suffixes[slots.length] = [{ vector: zero, torso: 0 }];
  let step = 1;
  // The first depth is left out: its list is the most expensive to build and would only be tested
  // once per body piece; trying its options one by one costs less.
  for (let depth = slots.length - 1; depth >= 1; depth -= 1) {
    const own = suffixFront(
      (slots[depth] ?? []).map((option) => ({ vector: option.vector, torso: option.torsoUp ? 1 : 0 })),
    );
    const candidates: Suffix[] = [];
    for (const option of own) {
      for (const next of suffixes[depth + 1] ?? []) {
        const torso = option.torso + next.torso;
        const cap = caps[depth]?.[torso] ?? [];
        candidates.push({
          vector: option.vector.map((value, index) =>
            Math.min(cap[index] ?? Number.POSITIVE_INFINITY, value + (next.vector[index] ?? 0)),
          ),
          torso,
        });
      }
    }
    let front = suffixFront(candidates, step);
    while (front.length > MAX_SUFFIXES) {
      step += 1;
      front = suffixFront(front, step);
    }
    suffixes[depth] = front;
  }
  return suffixes;
}

/** Reachable sums of one depth with the same number of Torso Up pieces, ready for fast tests. */
interface ReachGroup {
  torso: number;
  /** Best value of each tree in the group: a quick "no" when even that is not enough */
  max: Vector;
  /** Sorted on the first tree, best first, so a scan can stop early */
  vectors: Vector[];
}

function indexReach(front: Suffix[] | undefined, size: number): ReachGroup[] | undefined {
  if (!front) return undefined;
  const groups = new Map<number, ReachGroup>();
  for (const { vector, torso } of front) {
    let group = groups.get(torso);
    if (!group) groups.set(torso, (group = { torso, max: new Array<number>(size).fill(Number.NEGATIVE_INFINITY), vectors: [] }));
    group.vectors.push(vector);
    vector.forEach((value, index) => (group.max[index] = Math.max(group.max[index] ?? value, value)));
  }
  for (const group of groups.values()) group.vectors.sort((a, b) => (b[0] ?? 0) - (a[0] ?? 0));
  return [...groups.values()];
}

/** "Can the remaining slots, from this depth on, still reach every wanted skill?" */
type ReachTest = (depth: number, current: Vector, body: Vector) => boolean;

function buildReachTest(need: Vector, bodyOptions: Option[], later: Option[][]): ReachTest {
  const size = need.length;
  const reach = buildSuffixes(later, pointCaps(need, bodyOptions, later), size).map((front) => indexReach(front, size));
  const deficit = new Array<number>(size).fill(0);

  // Plain loops and early exits: this runs for every partial combination.
  return (depth, current, body) => {
    const groups = reach[depth];
    if (!groups || size === 0) return true;
    for (const group of groups) {
      let possible = true;
      for (let index = 0; index < size; index += 1) {
        const missing = (need[index] ?? 0) - (current[index] ?? 0) - group.torso * (body[index] ?? 0);
        deficit[index] = missing;
        if ((group.max[index] ?? 0) < missing) possible = false;
      }
      if (!possible) continue;
      const first = deficit[0] ?? 0;
      for (const vector of group.vectors) {
        if ((vector[0] ?? 0) < first) break;
        let reached = true;
        for (let index = 1; index < size && reached; index += 1) reached = (vector[index] ?? 0) >= (deficit[index] ?? 0);
        if (reached) return true;
      }
    }
    return false;
  };
}

/* ------------------------------------------------------------------ search */

const PROGRESS_EVERY = 1 << 12;

export function searchSets(input: SearchInput, onProgress?: SearchProgress): SearchOutcome {
  const size = input.required.length;
  const treeIndex = new Map(input.required.map(([treeId], index) => [treeId, index]));
  const need = input.required.map(([, points]) => points);
  const fills = buildFills(input.jewels, treeIndex, size);
  const jewelById = new Map(input.jewels.map((jewel) => [jewel.id, jewel]));

  const optionsBySlot = new Map<ArmorSlot, Option[]>(
    ARMOR_SLOT_ORDER.map((slot) => [
      slot,
      slotOptions(
        input.pieces.filter((piece) => piece.slot === slot),
        fills,
        treeIndex,
        size,
      ),
    ]),
  );
  const toOptions = (fillList: Fill[], base: Vector): Option[] =>
    fillList.map((fill) => ({ vector: addVectors(base, fill.vector), piece: null, jewels: fill.jewels, torsoUp: false, defense: 0 }));
  const weaponOptions = toOptions(fills[input.weaponSlots] ?? [], new Array<number>(size).fill(0));
  const talismanOptions = toOptions(
    fills[input.talisman.slots] ?? [],
    makeVector(input.talisman.skills, treeIndex, size),
  );

  const bodyOptions = optionsBySlot.get("body") ?? [];
  const laterSlots: { slot: GearSlot; options: Option[] }[] = [
    ...ARMOR_SLOT_ORDER.filter((slot) => slot !== "body").map((slot) => ({ slot, options: optionsBySlot.get(slot) ?? [] })),
    { slot: "weapon", options: weaponOptions },
    { slot: "talisman", options: talismanOptions },
  ];

  const results: SetResult[] = [];
  const chosen: Option[] = new Array<Option>(laterSlots.length);
  let nodes = 0;
  let stopped = false;
  let bodyDone = 0;

  const recordResult = (body: Option) => {
    const totals = new Map<number, number>();
    const add = (skills: SkillPoints[], times = 1) => {
      for (const [treeId, points] of skills) totals.set(treeId, (totals.get(treeId) ?? 0) + points * times);
    };
    const jewelSkills = (ids: number[]) => ids.flatMap((id) => jewelById.get(id)?.skills ?? []);
    const torsoCopies = chosen.filter((option) => option.torsoUp).length;
    add(body.piece?.skills ?? [], 1 + torsoCopies);
    add(jewelSkills(body.jewels), 1 + torsoCopies);
    for (const option of chosen) {
      add(option.piece?.skills ?? []);
      add(jewelSkills(option.jewels));
    }
    add(input.talisman.skills);

    const penalties = [...totals.entries()]
      .filter(([treeId, total]) => {
        const threshold = input.penaltyThresholds[treeId];
        return threshold !== undefined && total <= threshold;
      })
      .map(([treeId]) => treeId);
    if (input.avoidPenalties && penalties.length > 0) return;

    const armor: SetResult["armor"] = {};
    const decorations: SetResult["decorations"] = {};
    const place = (slot: GearSlot, option: Option) => {
      if (option.piece) armor[option.piece.slot] = option.piece.id;
      if (option.jewels.length > 0) decorations[slot] = option.jewels;
    };
    place("body", body);
    laterSlots.forEach(({ slot }, index) => {
      const option = chosen[index];
      if (option) place(slot, option);
    });
    const defense = body.defense + chosen.reduce((total, option) => total + option.defense, 0);
    results.push({ armor, decorations, defense, penalties });
    if (results.length >= input.limit) stopped = true;
  };

  const canReach = buildReachTest(need, bodyOptions, laterSlots.map(({ options }) => options));
  const startedAt = Date.now();

  for (const body of bodyOptions) {
    const canFinish = (depth: number, current: Vector) => canReach(depth, current, body.vector);

    const visit = (depth: number, current: Vector) => {
      if (stopped) return;
      nodes += 1;
      if (nodes > input.nodeBudget) {
        stopped = true;
        return;
      }
      if (nodes % PROGRESS_EVERY === 0) {
        if (Date.now() - startedAt > input.timeBudgetMs) {
          stopped = true;
          return;
        }
        onProgress?.(bodyDone / bodyOptions.length, results.length);
      }
      if (!canFinish(depth, current)) return;
      const slot = laterSlots[depth];
      if (!slot) {
        recordResult(body);
        return;
      }
      for (const option of slot.options) {
        chosen[depth] = option;
        const added = option.torsoUp ? addVectors(option.vector, body.vector) : option.vector;
        visit(depth + 1, addVectors(current, added));
        if (stopped) return;
      }
    };
    visit(0, body.vector);
    bodyDone += 1;
    if (stopped) break;
  }

  onProgress?.(1, results.length);
  results.sort((a, b) => a.penalties.length - b.penalties.length || b.defense - a.defense);
  return { results, exhaustive: !stopped, nodes };
}
