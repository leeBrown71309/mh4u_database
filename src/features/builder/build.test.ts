import { describe, expect, it } from "vitest";
import type { Armor, Decoration, SkillTree, Weapon } from "@/data/schema";
import {
  activeSkill,
  cleanBuild,
  computeDefense,
  computeSkillTotals,
  EMPTY_BUILD,
  nextSkill,
  parseBuild,
  pieceAt,
  resolveBuild,
  serializeBuild,
  TORSO_UP_TREE_ID,
  withHunter,
  type Build,
  type BuildData,
} from "./build";

const ATTACK = 33;
const DEFENSE = 112;

function armor(id: number, slot: Armor["slot"], skills: Armor["skills"], slots = 0): Armor {
  return {
    id,
    name: { en: `Armor ${id}` },
    slot,
    hunter: "both",
    gender: "both",
    rarity: 1,
    defense: 10,
    maxDefense: 20,
    resistances: [1, 0, 0, 0, -1],
    slots,
    skills,
    materials: [],
    price: 0,
  };
}

function decoration(id: number, slots: number, skills: Decoration["skills"]): Decoration {
  return { id, name: { en: `Jewel ${id}` }, rarity: 1, slots, skills, recipes: [] };
}

const WEAPON = { id: 500, slots: 2, defense: 5, class: "Great Sword" } as Weapon;

const DATA: BuildData = {
  weapons: new Map([[WEAPON.id, WEAPON]]),
  armor: new Map(
    [
      armor(1, "head", [[ATTACK, 2]], 1),
      armor(2, "body", [[ATTACK, 3], [DEFENSE, 1]], 1),
      armor(3, "arms", [[TORSO_UP_TREE_ID, 1]]),
      armor(4, "waist", [[ATTACK, 1]], 3),
      armor(5, "legs", [[TORSO_UP_TREE_ID, 1]]),
    ].map((piece) => [piece.id, piece]),
  ),
  decorations: new Map(
    [decoration(10, 1, [[ATTACK, 1]]), decoration(11, 2, [[ATTACK, 3], [DEFENSE, -1]]), decoration(12, 3, [[ATTACK, 5]])].map(
      (jewel) => [jewel.id, jewel],
    ),
  ),
};

const ATTACK_TREE: SkillTree = {
  id: ATTACK,
  name: { en: "Attack" },
  skills: [
    { points: -10, name: { en: "Attack Down (S)" } },
    { points: -15, name: { en: "Attack Down (M)" } },
    { points: 10, name: { en: "Attack Up (S)" } },
    { points: 15, name: { en: "Attack Up (M)" } },
  ],
};

describe("build URL format", () => {
  it("round-trips a full build", () => {
    const build: Build = {
      hunter: "gunner",
      weaponId: null,
      weaponSlots: 2,
      armor: { head: 1, legs: 5 },
      talisman: { slots: 2, skills: [[ATTACK, 5], [DEFENSE, -3]] },
      decorations: { head: [10], talisman: [11] },
    };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(serializeBuild(build))) if (value !== null) params.set(key, value);
    expect(params.toString()).toBe("hunter=gunner&ws=2&t=2_33_5_112_-3&head=1&legs=5&j_head=10&j_talisman=11");
    expect(parseBuild(params)).toEqual(build);
  });

  it("ignores malformed values instead of failing", () => {
    const build = parseBuild(new URLSearchParams("w=abc&ws=9&head=-4&t=7_33_0_x_2&j_body=10.zz.11"));
    expect(build.weaponId).toBeNull();
    expect(build.weaponSlots).toBe(3);
    expect(build.armor.head).toBeUndefined();
    expect(build.talisman).toEqual({ slots: 3, skills: [] });
    expect(build.decorations.body).toEqual([10, 11]);
  });

  it("clears every parameter of the previous build", () => {
    expect(serializeBuild(EMPTY_BUILD)).toMatchObject({ w: null, head: null, t: null, j_head: null });
  });
});

describe("resolveBuild", () => {
  it("drops decorations that no longer fit and pieces in the wrong slot", () => {
    const build: Build = {
      ...EMPTY_BUILD,
      weaponId: WEAPON.id,
      armor: { head: 1, arms: 2 },
      decorations: { weapon: [10, 12, 10], head: [11] },
    };
    const pieces = resolveBuild(build, DATA);
    expect(pieces.map((piece) => piece.slot)).toEqual(["weapon", "head", "body", "arms", "waist", "legs", "talisman"]);
    expect(pieceAt(pieces, "weapon").decorations.map((jewel) => jewel.id)).toEqual([10, 10]);
    expect(pieceAt(pieces, "head").decorations).toEqual([]);
    expect(pieceAt(pieces, "arms").armor).toBeUndefined();
    expect(cleanBuild(build, pieces)).toMatchObject({ armor: { head: 1 }, decorations: { weapon: [10, 10] } });
  });
});

describe("withHunter", () => {
  it("keeps shared pieces and removes those of the other hunter type", () => {
    const data: BuildData = {
      ...DATA,
      armor: new Map([
        [1, { ...armor(1, "head", []), hunter: "blade" }],
        [2, { ...armor(2, "body", []), hunter: "both" }],
      ]),
    };
    const build = withHunter({ ...EMPTY_BUILD, armor: { head: 1, body: 2 } }, "gunner", data);
    expect(build).toMatchObject({ hunter: "gunner", armor: { body: 2 } });
    expect(build.armor.head).toBeUndefined();
  });
});

describe("computeSkillTotals", () => {
  it("adds armor, decorations and talisman points", () => {
    const build: Build = {
      ...EMPTY_BUILD,
      armor: { head: 1, waist: 4 },
      talisman: { slots: 0, skills: [[ATTACK, 4]] },
      decorations: { waist: [11, 10] },
    };
    const { total, bySlot } = computeSkillTotals(resolveBuild(build, DATA));
    expect(total.get(ATTACK)).toBe(2 + 1 + 3 + 1 + 4);
    expect(total.get(DEFENSE)).toBe(-1);
    expect(bySlot.get(ATTACK)?.get("waist")).toBe(5);
  });

  it("repeats the body points, decorations included, for each Torso Up piece", () => {
    const build: Build = { ...EMPTY_BUILD, armor: { body: 2, arms: 3, legs: 5 }, decorations: { body: [10] } };
    const { total, bySlot } = computeSkillTotals(resolveBuild(build, DATA));
    expect(total.get(ATTACK)).toBe((3 + 1) * 3);
    expect(total.get(DEFENSE)).toBe(3);
    expect(bySlot.get(ATTACK)?.get("legs")).toBe(4);
    expect(total.has(TORSO_UP_TREE_ID)).toBe(false);
  });
});

describe("activeSkill and nextSkill", () => {
  it("picks the highest threshold reached on either side", () => {
    expect(activeSkill(ATTACK_TREE, 9)).toBeUndefined();
    expect(activeSkill(ATTACK_TREE, 14)?.points).toBe(10);
    expect(activeSkill(ATTACK_TREE, 20)?.points).toBe(15);
    expect(activeSkill(ATTACK_TREE, -12)?.points).toBe(-10);
    expect(activeSkill(ATTACK_TREE, -15)?.points).toBe(-15);
  });

  it("tells how many points the next skill needs", () => {
    expect(nextSkill(ATTACK_TREE, 12)).toMatchObject({ missing: 3, skill: { points: 15 } });
    expect(nextSkill(ATTACK_TREE, -4)).toMatchObject({ missing: 14, skill: { points: 10 } });
    expect(nextSkill(ATTACK_TREE, 15)).toBeUndefined();
  });
});

describe("computeDefense", () => {
  it("sums weapon and armor defense and resistances", () => {
    const pieces = resolveBuild({ ...EMPTY_BUILD, weaponId: WEAPON.id, armor: { head: 1, body: 2 } }, DATA);
    expect(computeDefense(pieces)).toEqual({ base: 25, max: 45, resistances: [2, 0, 0, 0, -2] });
  });
});
