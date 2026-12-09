/**
 * Criteria of the set search, kept in the query string like the builder's build, so a search can be
 * reloaded or shared. `?s=31_20.42_10&hunter=gunner&ws=2&r=6&t=1_31_4`.
 */
import type { SkillPoints } from "@/data/schema";
import { MAX_SLOTS, parseTalisman, type BuildHunter, type Talisman } from "./build";

export type GenderChoice = "all" | "male" | "female";

export interface SearchCriteria {
  /** Wanted skills as [skillTreeId, threshold] */
  skills: SkillPoints[];
  hunter: BuildHunter;
  gender: GenderChoice;
  weaponSlots: number;
  /** Highest armor rarity allowed: players search with the gear they can craft now */
  maxRarity: number;
  talisman: Talisman;
  avoidPenalties: boolean;
}

export const MAX_RARITY = 10;
/** More than this and no set exists anyway: the game only has so many slots. */
export const MAX_WANTED_SKILLS = 7;

export function parseCriteria(params: URLSearchParams): SearchCriteria {
  const skills: SkillPoints[] = [];
  for (const part of (params.get("s") ?? "").split(".")) {
    const [treeId = Number.NaN, points = Number.NaN] = part.split("_").map(Number);
    if (!Number.isInteger(treeId) || !Number.isInteger(points) || points <= 0) continue;
    // One threshold per tree: the first one wins.
    if (!skills.some(([id]) => id === treeId)) skills.push([treeId, points]);
  }
  const number = (key: string, fallback: number, max: number) => {
    const value = Number(params.get(key) ?? fallback);
    return Number.isInteger(value) ? Math.min(max, Math.max(0, value)) : fallback;
  };
  const gender = params.get("g");
  return {
    skills: skills.slice(0, MAX_WANTED_SKILLS),
    hunter: params.get("hunter") === "gunner" ? "gunner" : "blade",
    gender: gender === "male" || gender === "female" ? gender : "all",
    weaponSlots: number("ws", 0, MAX_SLOTS),
    maxRarity: Math.max(1, number("r", MAX_RARITY, MAX_RARITY)),
    talisman: parseTalisman(params.get("t")),
    avoidPenalties: params.get("pen") !== "1",
  };
}

/** Query parameters of the criteria; `null` removes a parameter left at its default. */
export function serializeSkills(skills: SkillPoints[]): string | null {
  return skills.length > 0 ? skills.map(([treeId, points]) => `${treeId}_${points}`).join(".") : null;
}
