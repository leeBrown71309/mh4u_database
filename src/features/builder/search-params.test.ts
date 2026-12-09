import { describe, expect, it } from "vitest";
import { parseCriteria, serializeSkills } from "./search-params";

describe("search criteria in the URL", () => {
  it("reads every criterion", () => {
    const criteria = parseCriteria(new URLSearchParams("s=31_20.42_10&hunter=gunner&g=female&ws=2&r=6&t=1_31_4&pen=1"));
    expect(criteria).toEqual({
      skills: [[31, 20], [42, 10]],
      hunter: "gunner",
      gender: "female",
      weaponSlots: 2,
      maxRarity: 6,
      talisman: { slots: 1, skills: [[31, 4]] },
      avoidPenalties: false,
    });
  });

  it("falls back to defaults and drops malformed or repeated skills", () => {
    const criteria = parseCriteria(new URLSearchParams("s=31_20.x_3.31_10.42_-5&ws=9&r=0"));
    expect(criteria).toMatchObject({ skills: [[31, 20]], hunter: "blade", gender: "all", weaponSlots: 3, maxRarity: 1 });
    expect(criteria.avoidPenalties).toBe(true);
  });

  it("writes skills back in the same format", () => {
    expect(serializeSkills([[31, 20], [42, 10]])).toBe("31_20.42_10");
    expect(serializeSkills([])).toBeNull();
  });
});
