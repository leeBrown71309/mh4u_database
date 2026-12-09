import { describe, expect, it } from "vitest";
import type { Armor, ArmorSlot, Decoration, SkillPoints } from "@/data/schema";
import { computeSkillTotals, EMPTY_BUILD, resolveBuild, TORSO_UP_TREE_ID, type Build, type BuildData } from "./build";
import { paretoFront, searchSets, type SearchInput, type SearchJewel, type SearchPiece, type SetResult } from "./set-search";

const ATTACK = 31;
const EXPERT = 42;
const DEFENSE = 112;

let nextId = 100;
function piece(slot: ArmorSlot, skills: SkillPoints[], slots = 0, defense = 10): SearchPiece {
  nextId += 1;
  return { id: nextId, slot, slots, skills, defense, torsoUp: skills.some(([tree]) => tree === TORSO_UP_TREE_ID) };
}

const JEWELS: SearchJewel[] = [
  { id: 1, slots: 1, skills: [[ATTACK, 1], [DEFENSE, -1]] },
  { id: 2, slots: 2, skills: [[ATTACK, 3], [DEFENSE, -1]] },
  { id: 3, slots: 1, skills: [[EXPERT, 1]] },
  // Beaten by jewel 1 on every wanted tree: must never be needed.
  { id: 4, slots: 2, skills: [[ATTACK, 1]] },
];

function input(overrides: Partial<SearchInput>): SearchInput {
  return {
    required: [[ATTACK, 10]],
    pieces: [],
    jewels: JEWELS,
    weaponSlots: 0,
    talisman: { slots: 0, skills: [] },
    penaltyThresholds: { [DEFENSE]: -10 },
    avoidPenalties: false,
    limit: 50,
    nodeBudget: 1_000_000,
    timeBudgetMs: 10_000,
    ...overrides,
  };
}

/** Checks a result with the builder's own rules, so search and builder can never disagree. */
function totalsOf(result: SetResult, all: SearchPiece[], weaponSlots: number, talisman: Build["talisman"]) {
  const data: BuildData = {
    weapons: new Map(),
    armor: new Map(
      all.map((entry) => [
        entry.id,
        { ...entry, name: { en: "" }, hunter: "both", gender: "both", rarity: 1, resistances: [], materials: [], price: 0 } as Armor,
      ]),
    ),
    decorations: new Map(JEWELS.map((jewel) => [jewel.id, { ...jewel, name: { en: "" }, rarity: 1, recipes: [] } as Decoration])),
  };
  const build: Build = { ...EMPTY_BUILD, weaponSlots, talisman, armor: result.armor, decorations: result.decorations };
  return computeSkillTotals(resolveBuild(build, data)).total;
}

describe("paretoFront", () => {
  it("drops beaten and equal items", () => {
    const front = paretoFront([[3, 1], [2, 1], [1, 4], [3, 1]], (vector) => vector, () => 0);
    expect(front).toEqual([[1, 4], [3, 1]]);
  });
});

describe("searchSets", () => {
  it("finds sets that really activate the wanted skills, decorations included", () => {
    const pieces = [
      piece("head", [[ATTACK, 3]], 1),
      piece("body", [[ATTACK, 2]], 2),
      piece("arms", [[ATTACK, 1]], 0),
      piece("waist", [[ATTACK, 2]], 1),
      piece("legs", [[ATTACK, 1], [EXPERT, 2]], 1),
    ];
    const talisman = { slots: 0, skills: [[EXPERT, 2]] as SkillPoints[] };
    const outcome = searchSets(input({ pieces, required: [[ATTACK, 10], [EXPERT, 5]], talisman }));
    expect(outcome.exhaustive).toBe(true);
    expect(outcome.results.length).toBeGreaterThan(0);
    for (const result of outcome.results) {
      const totals = totalsOf(result, pieces, 0, talisman);
      expect(totals.get(ATTACK)).toBeGreaterThanOrEqual(10);
      expect(totals.get(EXPERT)).toBeGreaterThanOrEqual(5);
      expect(Object.values(result.decorations).flat()).not.toContain(4);
    }
  });

  it("uses Torso Up pieces to copy the body", () => {
    const body = piece("body", [[ATTACK, 4]]);
    const torso = [piece("arms", [[TORSO_UP_TREE_ID, 1]]), piece("legs", [[TORSO_UP_TREE_ID, 1]])];
    const outcome = searchSets(input({ pieces: [body, ...torso], required: [[ATTACK, 12]] }));
    expect(outcome.results).toHaveLength(1);
    expect(outcome.results[0]?.armor).toEqual({ body: body.id, arms: torso[0]?.id, legs: torso[1]?.id });
  });

  it("returns nothing, exhaustively, when the skills cannot be reached", () => {
    const outcome = searchSets(input({ pieces: [piece("head", [[ATTACK, 2]], 3)], required: [[ATTACK, 20]] }));
    expect(outcome).toMatchObject({ results: [], exhaustive: true });
  });

  it("can leave out sets with an active penalty skill", () => {
    const pieces = [piece("head", [[ATTACK, 5], [DEFENSE, -6]]), piece("body", [[ATTACK, 5], [DEFENSE, -6]])];
    const open = searchSets(input({ pieces }));
    expect(open.results[0]?.penalties).toEqual([DEFENSE]);
    expect(searchSets(input({ pieces, avoidPenalties: true })).results).toEqual([]);
  });

  it("stops at the limit and says the search was not exhaustive", () => {
    // Two pieces per slot that neither beats the other: 32 valid sets.
    const pieces = (["head", "body", "arms", "waist", "legs"] as ArmorSlot[]).flatMap((slot) => [
      piece(slot, [[ATTACK, 5]]),
      piece(slot, [[ATTACK, 4], [EXPERT, 1]]),
    ]);
    const outcome = searchSets(input({ pieces, required: [[ATTACK, 10], [EXPERT, 0]], limit: 3 }));
    expect(outcome.results).toHaveLength(3);
    expect(outcome.exhaustive).toBe(false);
  });
});
