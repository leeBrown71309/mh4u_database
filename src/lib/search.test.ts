import { describe, expect, it } from "vitest";
import type { IndexEntry } from "@/data/schema";
import { matchesQuery, normalizeSearch, searchIndex } from "./search";

const INDEX: IndexEntry[] = [
  { k: "monster", id: 1, n: { en: "Rathalos" } },
  { k: "item", id: 2, n: { en: "Rathalos Scale", fr: "Écaille Rathalos" } },
  { k: "armor", id: 3, n: { en: "Rathalos Helm", fr: "Casque Rathalos" } },
  { k: "weapon", id: 4, n: { en: "Iron Sword", fr: "Épée de fer" } },
  { k: "item", id: 5, n: { en: "Heart", fr: "Cœur" } },
];

describe("normalizeSearch", () => {
  it("removes accents, case and punctuation", () => {
    expect(normalizeSearch("  Écaille-Rathalos! ")).toBe("ecaille rathalos");
    expect(normalizeSearch("Cœur")).toBe("coeur");
  });
});

describe("searchIndex", () => {
  it("ranks the exact match first", () => {
    expect(searchIndex(INDEX, "rathalos")[0]?.entry.id).toBe(1);
  });

  it("matches French and English names without accents", () => {
    expect(searchIndex(INDEX, "epee").map((result) => result.entry.id)).toEqual([4]);
    expect(searchIndex(INDEX, "iron sword").map((result) => result.entry.id)).toEqual([4]);
    expect(searchIndex(INDEX, "coeur").map((result) => result.entry.id)).toEqual([5]);
  });

  it("filters by kind and limits results", () => {
    expect(searchIndex(INDEX, "rathalos", { kinds: ["armor"] }).map((result) => result.entry.id)).toEqual([3]);
    expect(searchIndex(INDEX, "rathalos", { limit: 2 })).toHaveLength(2);
  });

  it("returns nothing for an empty query", () => {
    expect(searchIndex(INDEX, "   ")).toEqual([]);
  });
});

describe("matchesQuery", () => {
  it("requires every word somewhere in one of the names", () => {
    expect(matchesQuery(["Rathalos Scale", "Écaille Rathalos"], "ecaille rath")).toBe(true);
    expect(matchesQuery(["Rathalos Scale"], "ecaille")).toBe(false);
    expect(matchesQuery(["anything"], "")).toBe(true);
  });
});
