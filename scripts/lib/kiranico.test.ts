import { describe, expect, it } from "vitest";
import { decodeEntities, normalizeName, parseKiranicoQuestRows } from "./kiranico.ts";

describe("decodeEntities", () => {
  it("decodes named, accented and numeric entities", () => {
    expect(decodeEntities("Ep&eacute;e &amp; bouclier")).toBe("Epée & bouclier");
    expect(decodeEntities("&Eacute;v&egrave;nement")).toBe("Évènement");
    expect(decodeEntities("&#233;&#x00E8;")).toBe("éè");
    expect(decodeEntities("c&oelig;ur")).toBe("cœur");
  });

  it("leaves unknown entities untouched", () => {
    expect(decodeEntities("&unknown;")).toBe("&unknown;");
  });
});

describe("normalizeName", () => {
  it("ignores case, accents and punctuation", () => {
    expect(normalizeName("Leçon : Épée & bouclier")).toBe(normalizeName("lecon epee bouclier"));
  });
});

describe("parseKiranicoQuestRows", () => {
  // Minimal copy of the two-row layout of a Kiranico quest list.
  const quest = (hub: string, name: string, goal: string, subGoal: string) => `
    <tr>
      <td rowspan="2" class="shrink">${hub}</td>
      <td rowspan="2" class="shrink"> <a href="/fr/mh4u/quest/1">${name}</a>
        <small><table><tr><td>Key</td></tr></table></small>
      </td>
      <td><small>${goal}</small></td>
      <td>rewards</td>
    </tr>
    <tr>
      <td><small><a href="/map">Steppe</a></small></td>
      <td><small>${subGoal}</small></td>
    </tr>`;

  it("reads stars, name, goal and sub goal of each quest", () => {
    const html =
      quest("Caravane 1", "Qu&ecirc;te du steak", "Livrer 1 steak", "") +
      quest("Guilde 3", "Chasse", "Tuer 1 Rathalos", "Briser la t&ecirc;te");
    expect(parseKiranicoQuestRows(html)).toEqual([
      { stars: 1, name: "Quête du steak", goal: "Livrer 1 steak", subGoal: "" },
      { stars: 3, name: "Chasse", goal: "Tuer 1 Rathalos", subGoal: "Briser la tête" },
    ]);
  });

  it("returns nothing for an unrelated page", () => {
    expect(parseKiranicoQuestRows("<html><body>Maintenance</body></html>")).toEqual([]);
  });
});
