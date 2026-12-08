/** Parsers for the text-encoded columns of the MH4U database. Each one fails soft: bad input returns undefined. */
import type { Ammo } from "../../src/data/schema.ts";

const SHARPNESS_SEGMENTS = 7;

/** "11.16.3.0.0.0.0 11.16.9.2.0.0.0" -> [[11,16,3,0,0,0,0],[11,16,9,2,0,0,0]] (base bar, Sharpness+1 bar) */
export function parseSharpness(text: string | null): [number[], number[]] | undefined {
  if (!text) return undefined;
  const bars = text.trim().split(/\s+/).map((bar) => bar.split(".").map(Number));
  if (bars.length !== 2) return undefined;
  const [base, plus] = bars as [number[], number[]];
  const valid = (bar: number[]) => bar.length === SHARPNESS_SEGMENTS && bar.every(Number.isFinite);
  return valid(base) && valid(plus) ? [base, plus] : undefined;
}

/** "" -> [0], "15" -> [15], "-45/20" -> [-45, 20] */
export function parseAffinity(text: string | null): number[] | undefined {
  if (!text || text.trim() === "") return [0];
  const values = text.split("/").map((value) => Number(value.trim()));
  return values.every(Number.isFinite) ? values : undefined;
}

/** "Normal1 4|Pierce1 2*|" -> [{name: "Normal1", count: 4, marked: false}, {name: "Pierce1", count: 2, marked: true}] */
export function parseAmmo(text: string | null): Ammo[] | undefined {
  if (!text) return undefined;
  const entries = text.split("|").filter((entry) => entry.trim() !== "");
  const ammo: Ammo[] = [];
  for (const entry of entries) {
    const match = /^(.+?)\s+(\d+)(\*?)$/.exec(entry.trim());
    if (!match) return undefined;
    ammo.push({ name: match[1]!, count: Number(match[2]), marked: match[3] === "*" });
  }
  return ammo.length > 0 ? ammo : undefined;
}

/** "A|B|-|C" -> ["A", "B", "C"]; blank -> undefined */
export function parseList(text: string | null): string[] | undefined {
  if (!text) return undefined;
  const values = text
    .split("|")
    .map((value) => value.trim())
    .filter((value) => value !== "" && value !== "-");
  return values.length > 0 ? values : undefined;
}

/** "2/3/7/8" -> [2, 3, 7, 8] */
export function parseAreas(text: string | null): number[] {
  if (!text) return [];
  return text
    .split("/")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value) && value > 0);
}

/** Lower-case, accent-free, dash-separated file name: "Dah'ren Mohran" -> "dahren-mohran" */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** "Ore-Red.png" -> "ore-red"; "MH4U-Rathalos_Icon.png" -> "rathalos"; "maps_mh4_great_sea.png" -> "great-sea" */
export function iconSlug(fileName: string): string {
  const stem = fileName.replace(/\.(png|jpg)$/i, "");
  return slugify(stem.replace(/^MH4U-/, "").replace(/_Icon$/, "").replace(/^maps_mh4_/, ""));
}

/** Empty strings and nulls of the source become undefined. */
export function blank(value: string | null | undefined): string | undefined {
  if (value === null || value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}
