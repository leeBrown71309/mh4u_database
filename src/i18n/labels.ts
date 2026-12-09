/**
 * Translated labels for the fixed vocabularies of the data files (item types, weapon classes,
 * elements, ranks...). Data values are English keys; unknown values are shown as-is.
 */
import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import { useCallback } from "react";
import { useLingui } from "@lingui/react";

export const ITEM_TYPES: Record<string, MessageDescriptor> = {
  Account: msg`Trade goods`,
  Ammo: msg`Ammo`,
  Bait: msg`Bait`,
  Bone: msg`Bone`,
  Book: msg`Book`,
  Bug: msg`Bug`,
  "Coin/Ticket": msg`Coin / Ticket`,
  Coating: msg`Coating`,
  Commodity: msg`Commodity`,
  Consumable: msg`Consumable`,
  Decoration: msg`Decoration`,
  Fish: msg`Fish`,
  Flesh: msg`Monster part`,
  Meat: msg`Meat`,
  Nectar: msg`Nectar`,
  Ore: msg`Ore`,
  Other: msg`Other`,
  Plant: msg`Plant`,
  "Sac/Fluid": msg`Sac / Fluid`,
  Scrap: msg`Scrap`,
  Supply: msg`Supply`,
  Tool: msg`Tool`,
  Wystone: msg`Wystone`,
};

export const WEAPON_CLASSES: Record<string, MessageDescriptor> = {
  "Great Sword": msg`Great Sword`,
  "Long Sword": msg`Long Sword`,
  "Sword and Shield": msg`Sword and Shield`,
  "Dual Blades": msg`Dual Blades`,
  Hammer: msg`Hammer`,
  "Hunting Horn": msg`Hunting Horn`,
  Lance: msg`Lance`,
  Gunlance: msg`Gunlance`,
  "Switch Axe": msg`Switch Axe`,
  "Charge Blade": msg`Charge Blade`,
  "Insect Glaive": msg`Insect Glaive`,
  "Light Bowgun": msg`Light Bowgun`,
  "Heavy Bowgun": msg`Heavy Bowgun`,
  Bow: msg`Bow`,
};

export const ARMOR_SLOTS: Record<string, MessageDescriptor> = {
  head: msg`Head`,
  body: msg`Chest`,
  arms: msg`Arms`,
  waist: msg`Waist`,
  legs: msg`Legs`,
};

export const HUNTER_TYPES: Record<string, MessageDescriptor> = {
  blade: msg`Blademaster`,
  gunner: msg`Gunner`,
  both: msg`Both`,
};

export const GENDERS: Record<string, MessageDescriptor> = {
  male: msg`Male`,
  female: msg`Female`,
  both: msg`Any`,
};

export const QUEST_HUBS: Record<string, MessageDescriptor> = {
  Caravan: msg`Caravan`,
  Guild: msg`Guild`,
  Event: msg`Event`,
  Arena: msg`Arena`,
};

export const QUEST_TYPES: Record<string, MessageDescriptor> = {
  Key: msg`Key`,
  Urgent: msg`Urgent`,
  Normal: msg`Normal`,
};

export const RANKS: Record<string, MessageDescriptor> = {
  LR: msg`Low Rank`,
  HR: msg`High Rank`,
  G: msg`G Rank`,
};

export const ELEMENTS: Record<string, MessageDescriptor> = {
  Fire: msg`Fire`,
  Water: msg`Water`,
  Thunder: msg`Thunder`,
  Ice: msg`Ice`,
  Dragon: msg`Dragon`,
  Poison: msg`Poison`,
  Paralysis: msg`Paralysis`,
  Sleep: msg`Sleep`,
  Blastblight: msg`Blast`,
};

export const STATUSES: Record<string, MessageDescriptor> = {
  Poison: msg`Poison`,
  Sleep: msg`Sleep`,
  Para: msg`Paralysis`,
  KO: msg`Stun`,
  Exhaust: msg`Exhaust`,
  Blast: msg`Blast`,
  Jump: msg`Jump`,
  Mount: msg`Mount`,
};

export const WEAKNESS_STATES: Record<string, MessageDescriptor> = {
  Normal: msg`Normal`,
  Enraged: msg`Enraged`,
  Charged: msg`Charged`,
};

export const GATHER_SITES: Record<string, MessageDescriptor> = {
  Fish: msg`Fishing`,
  Gather: msg`Gathering`,
  Bug: msg`Bug catching`,
  Mine: msg`Mining`,
};

export const REWARD_SLOTS: Record<string, MessageDescriptor> = {
  A: msg`Main reward A`,
  B: msg`Main reward B`,
  Sub: msg`Subquest reward`,
};

export const SPECIES: Record<string, MessageDescriptor> = {
  "Flying Wyvern": msg`Flying Wyvern`,
  "Bird Wyvern": msg`Bird Wyvern`,
  "Elder Dragon": msg`Elder Dragon`,
  "Fanged Beast": msg`Fanged Beast`,
  Herbivore: msg`Herbivore`,
  Neopteron: msg`Neopteron`,
  Amphibian: msg`Amphibian`,
  "Brute Wyvern": msg`Brute Wyvern`,
  Leviathan: msg`Leviathan`,
  Carapaceon: msg`Carapaceon`,
  "Snake Wyvern": msg`Snake Wyvern`,
  "Fanged Wyvern": msg`Fanged Wyvern`,
  Lynian: msg`Lynian`,
  "Piscine Wyvern": msg`Piscine Wyvern`,
  Temnoceran: msg`Temnoceran`,
  "Demi Elder": msg`Demi Elder`,
  "???": msg`Unknown`,
};

export const PHIALS: Record<string, MessageDescriptor> = {
  Power: msg`Power phial`,
  Element: msg`Element phial`,
  Impact: msg`Impact phial`,
  Poison: msg`Poison phial`,
  Paralysis: msg`Paralysis phial`,
  Exhaust: msg`Exhaust phial`,
  Dragon: msg`Dragon phial`,
};

export const KINSECT_TYPES: Record<string, MessageDescriptor> = {
  Blunt: msg`Blunt kinsect`,
  Cutting: msg`Cutting kinsect`,
};

/** Kinsect type alone, for tight rows where an icon already says "kinsect". */
export const KINSECT_TYPES_SHORT: Record<string, MessageDescriptor> = {
  Blunt: msg`Blunt`,
  Cutting: msg`Cutting`,
};

export const RELOAD_SPEEDS: Record<string, MessageDescriptor> = {
  Fastest: msg`Fastest`,
  Faster: msg`Fast`,
  Average: msg`Average`,
  Slower: msg`Slow`,
  Slowest: msg`Slowest`,
};

export const COOKING: Record<string, MessageDescriptor> = {
  Saute: msg`Sauté`,
  Stew: msg`Stew`,
  Steam: msg`Steam`,
  Fry: msg`Fry`,
  Meat: msg`Meat`,
  Fish: msg`Fish`,
  Grain: msg`Grain`,
  Vegetable: msg`Vegetable`,
  Dairy: msg`Dairy`,
  Drink: msg`Drink`,
  "Attack Up": msg`Attack up`,
  "Defense Up": msg`Defense up`,
  "Fire Res Up": msg`Fire res. up`,
  "Water Res Up": msg`Water res. up`,
  "Thunder Res Up": msg`Thunder res. up`,
  "Ice Res Up": msg`Ice res. up`,
  "Dragon Res Up": msg`Dragon res. up`,
  "Daily Skill": msg`Daily skill`,
  Tipsy: msg`Tipsy`,
};

/**
 * Returns a translator for one vocabulary; unknown keys are returned unchanged.
 * Stable until the language changes, so it can be a memo dependency.
 */
export function useLabels() {
  const { i18n } = useLingui();
  const locale = i18n.locale;
  return useCallback(
    (vocabulary: Record<string, MessageDescriptor>, key: string | undefined): string => {
      if (!key) return "";
      const descriptor = vocabulary[key];
      return descriptor ? i18n._(descriptor) : key;
    },
    // The i18n instance never changes; its locale is what changes the output.
    [i18n, locale],
  );
}

/** "Area 3" -> "Zone 3", "Camp", "Secret" */
export function useAreaLabel() {
  const { i18n } = useLingui();
  return (area: string): string => {
    const number = /^Area (\d+)$/.exec(area)?.[1];
    if (number) return i18n._(msg`Area ${number}`);
    if (area === "Camp") return i18n._(msg`Camp`);
    if (area === "Secret") return i18n._(msg`Secret area`);
    return area;
  };
}
