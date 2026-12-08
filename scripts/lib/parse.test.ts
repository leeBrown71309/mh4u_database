import { describe, expect, it } from "vitest";
import { blank, iconSlug, parseAffinity, parseAmmo, parseAreas, parseList, parseSharpness, slugify } from "./parse.ts";

describe("parseSharpness", () => {
  it("splits the base and Sharpness+1 bars", () => {
    expect(parseSharpness("11.16.3.0.0.0.0 11.16.9.2.0.0.0")).toEqual([
      [11, 16, 3, 0, 0, 0, 0],
      [11, 16, 9, 2, 0, 0, 0],
    ]);
  });

  it("rejects bars with the wrong number of segments", () => {
    expect(parseSharpness("1.2.3.4.5.6.7.8 1.2.3.4.5.6.7")).toBeUndefined();
    expect(parseSharpness("1.2.3.4.5.6.7")).toBeUndefined();
  });

  it("returns undefined for gunner weapons", () => {
    expect(parseSharpness(null)).toBeUndefined();
    expect(parseSharpness("")).toBeUndefined();
  });
});

describe("parseAffinity", () => {
  it("reads single, split and empty values", () => {
    expect(parseAffinity("15")).toEqual([15]);
    expect(parseAffinity("-45/20")).toEqual([-45, 20]);
    expect(parseAffinity("")).toEqual([0]);
    expect(parseAffinity(null)).toEqual([0]);
  });

  it("rejects garbage", () => {
    expect(parseAffinity("high")).toBeUndefined();
  });
});

describe("parseAmmo", () => {
  it("keeps the source star marker without interpreting it", () => {
    expect(parseAmmo("Normal1 4|Pierce1 2*|")).toEqual([
      { name: "Normal1", count: 4, marked: false },
      { name: "Pierce1", count: 2, marked: true },
    ]);
  });

  it("fails soft on malformed entries", () => {
    expect(parseAmmo("Normal1|")).toBeUndefined();
    expect(parseAmmo(null)).toBeUndefined();
  });
});

describe("parseList and parseAreas", () => {
  it("drops placeholders", () => {
    expect(parseList("A|B|-|C")).toEqual(["A", "B", "C"]);
    expect(parseList("-|")).toBeUndefined();
  });

  it("reads area lists and ignores invalid numbers", () => {
    expect(parseAreas("2/3/7/8")).toEqual([2, 3, 7, 8]);
    expect(parseAreas("0/x/4")).toEqual([4]);
    expect(parseAreas(null)).toEqual([]);
  });
});

describe("slugs", () => {
  it("produces accent-free file names", () => {
    expect(slugify("Dah'ren Mohran")).toBe("dahren-mohran");
    expect(slugify("Épée et bouclier")).toBe("epee-et-bouclier");
  });

  it("strips the icon file prefixes and suffixes", () => {
    expect(iconSlug("Ore-Red.png")).toBe("ore-red");
    expect(iconSlug("MH4U-Rathalos_Icon.png")).toBe("rathalos");
    expect(iconSlug("maps_mh4_great_sea.png")).toBe("great-sea");
  });

  it("turns blank strings into undefined", () => {
    expect(blank("  ")).toBeUndefined();
    expect(blank(null)).toBeUndefined();
    expect(blank(" x ")).toBe("x");
  });
});
