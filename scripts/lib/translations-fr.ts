/**
 * French translations for free-text values of the database that have no French column:
 * monster body parts, reward conditions and inflicted ailments.
 *
 * These are community translations built from vocabulary used by the French version of the game.
 * They are composed from parts ("Break" + "Tail"), so every source value resolves; an unknown word
 * makes `translate*` return undefined and the app falls back to English.
 */

const PART_WORDS: Record<string, string> = {
  Antenna: "Antenne",
  Arms: "Bras",
  Back: "Dos",
  "Back Blade": "Lame dorsale",
  "Back Fin": "Nageoire dorsale",
  "Back Leg": "Patte arrière",
  "Back Legs": "Pattes arrière",
  Beak: "Bec",
  Belly: "Ventre",
  Blowhole: "Évent",
  Body: "Corps",
  Breast: "Poitrine",
  "Broken Claw": "Pince brisée",
  Butt: "Arrière-train",
  Chest: "Torse",
  Claw: "Griffe",
  "Claw Tip": "Pointe de griffe",
  "Cover Skin": "Peau protectrice",
  Ear: "Oreille",
  Eye: "Œil",
  Face: "Face",
  Fang: "Croc",
  Fin: "Nageoire",
  "Front Fin": "Nageoire avant",
  "Front Leg": "Patte avant",
  "Front Legs": "Pattes avant",
  Head: "Tête",
  "Head Weakness": "Point faible de la tête",
  Horn: "Corne",
  Jaw: "Mâchoire",
  Leg: "Patte",
  "Leg Tip": "Bout de patte",
  Legs: "Pattes",
  "Lower Body": "Bas du corps",
  "Lowermost Lower Body": "Extrémité du bas du corps",
  Mouth: "Bouche",
  Neck: "Cou",
  "Poison Stinger": "Dard venimeux",
  "Resonating Organs": "Organes résonants",
  Shell: "Carapace",
  Tail: "Queue",
  "Tail Pincer": "Pince caudale",
  "Tail Tip": "Bout de queue",
  Talon: "Serre",
  Thigh: "Cuisse",
  Thorn: "Épine",
  "Upper Body": "Haut du corps",
  "Uppermost Lower Body": "Haut du bas du corps",
  Wing: "Aile",
  "Wing Flaps": "Membranes alaires",
  "Wing Leg": "Aile-patte",
  Winglegs: "Ailes-pattes",
  Wings: "Ailes",
};

const PART_STATES: Record<string, string> = {
  "Break Part": "partie destructible",
  Charged: "chargé",
  Enraged: "enragé",
  Fatiqued: "épuisé",
  Guarded: "en garde",
  "Ice Shield": "bouclier de glace",
  Invisible: "invisible",
  "On Back": "sur le dos",
  Savaged: "affamé",
  "Tail Inflated": "queue gonflée",
  Virused: "infecté",
  "Wind Barriered": "barrière de vent",
  "Without Hide": "sans peau",
};

/** "Claw/Tail Pincer (Break Part)" -> "Griffe/Pince caudale (partie destructible)" */
export function translatePart(part: string): string | undefined {
  const match = /^(.*?)(?: \((.*)\))?$/.exec(part);
  if (!match) return undefined;
  const words = (match[1] ?? "").split("/").map((word) => PART_WORDS[word.trim()]);
  if (words.some((word) => word === undefined)) return undefined;
  const state = match[2] ? PART_STATES[match[2]] : "";
  if (state === undefined) return undefined;
  return state ? `${words.join("/")} (${state})` : words.join("/");
}

const SHINY_DETAILS: Record<string, string> = {
  Blue: "bleu",
  Orange: "orange",
  Green: "vert",
  Gold: "or",
  Gray: "gris",
  Egg: "œuf",
  "Gold Egg": "œuf d'or",
  Bone: "os",
  Mushroom: "champignon",
  Ore: "minerai",
  "Breaking Ice": "glace brisée",
  Ballista: "baliste",
};

const CARVE_DETAILS: Record<string, string> = {
  KO: "K.O.",
  "KO Large Kelbi": "grand Kelbi K.O.",
  "Apparent Death": "mort apparente",
};

const FIXED_CONDITIONS: Record<string, string> = {
  Capture: "Capture",
  "Virus Reward": "Récompense du virus",
  "Mining Back": "Minage : dos",
  "Mining Ore": "Minage : minerai",
  "Mining Scale": "Minage : écaille",
  "Bug-Catching Back": "Capture d'insectes : dos",
};

/** Reward conditions such as "Break Tail", "Body Carve (KO)", "Shiny Drop (Gold Egg)". */
export function translateCondition(condition: string): string | undefined {
  const fixed = FIXED_CONDITIONS[condition];
  if (fixed) return fixed;
  const shiny = /^Shiny Drop(?: \((.*)\))?$/.exec(condition);
  if (shiny) {
    if (!shiny[1]) return "Objet brillant";
    const detail = SHINY_DETAILS[shiny[1]];
    return detail ? `Objet brillant (${detail})` : undefined;
  }
  const breakPart = /^Break (.*)$/.exec(condition);
  if (breakPart) {
    const part = PART_WORDS[breakPart[1] ?? ""];
    return part ? `Destruction : ${part.toLowerCase()}` : undefined;
  }
  const carve = /^(.*) Carve(?: \((.*)\))?$/.exec(condition);
  if (carve) {
    const part = PART_WORDS[carve[1] ?? ""];
    if (!part) return undefined;
    const detail = carve[2] ? CARVE_DETAILS[carve[2]] : "";
    if (detail === undefined) return undefined;
    return `Découpe : ${part.toLowerCase()}${detail ? ` (${detail})` : ""}`;
  }
  return undefined;
}

const AILMENTS: Record<string, string> = {
  Bleeding: "Saignement",
  Blastblight: "Fléau explosif",
  "Deadly Poison": "Poison mortel",
  "Defense Down": "Défense réduite",
  "Dragon Wind Pressure": "Pression du vent draconique",
  Dragonblight: "Fléau draconique",
  Fireblight: "Fléau de feu",
  "Frenzy Virus": "Virus Frénésie",
  Iceblight: "Fléau de glace",
  "Large Roar": "Rugissement (fort)",
  "Large Wind Pressure": "Pression du vent (forte)",
  "Life Drain": "Drain de vie",
  Paralysis: "Paralysie",
  Poison: "Poison",
  "Severe Dragonblight": "Fléau draconique grave",
  "Severe Fireblight": "Fléau de feu grave",
  "Severe Iceblight": "Fléau de glace grave",
  "Severe Thunderblight": "Fléau de foudre grave",
  "Severe Waterblight": "Fléau de l'eau grave",
  Sleep: "Sommeil",
  "Small Roar": "Rugissement (faible)",
  "Small Wind Pressure": "Pression du vent (faible)",
  Soiled: "Souillure",
  "Special Roar": "Rugissement spécial",
  Stun: "Étourdissement",
  Tarred: "Goudron",
  Thunderblight: "Fléau de foudre",
  Waterblight: "Fléau de l'eau",
  Webbed: "Toile",
};

export function translateAilment(ailment: string): string | undefined {
  return AILMENTS[ailment];
}
