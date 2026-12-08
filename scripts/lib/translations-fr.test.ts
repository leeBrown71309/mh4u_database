import { describe, expect, it } from "vitest";
import { translateAilment, translateCondition, translatePart } from "./translations-fr.ts";

describe("translateCondition", () => {
  it("translates fixed conditions", () => {
    expect(translateCondition("Capture")).toBe("Capture");
    expect(translateCondition("Virus Reward")).toBe("Récompense du virus");
  });

  it("translates shiny drops with and without detail", () => {
    expect(translateCondition("Shiny Drop")).toBe("Objet brillant");
    expect(translateCondition("Shiny Drop (Gold Egg)")).toBe("Objet brillant (œuf d'or)");
  });

  it("translates carves with their detail", () => {
    expect(translateCondition("Body Carve")).toBe("Découpe : corps");
    expect(translateCondition("Body Carve (KO)")).toBe("Découpe : corps (K.O.)");
  });

  it("returns undefined instead of guessing", () => {
    expect(translateCondition("Shiny Drop (Rainbow)")).toBeUndefined();
    expect(translateCondition("Something new")).toBeUndefined();
  });
});

describe("translatePart", () => {
  it("translates every word of a compound part", () => {
    expect(translatePart("Head")).toBe("Tête");
    expect(translatePart("Not A Real Part")).toBeUndefined();
  });
});

describe("translateAilment", () => {
  it("knows the blights", () => {
    expect(translateAilment("Iceblight")).toBe("Fléau de glace");
    expect(translateAilment("Unknown")).toBeUndefined();
  });
});
