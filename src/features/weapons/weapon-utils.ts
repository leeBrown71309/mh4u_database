import type { WeaponClass } from "@/data/schema";

/** Classes in the in-game forge order. */
export const WEAPON_CLASS_ORDER: WeaponClass[] = [
  "Great Sword",
  "Long Sword",
  "Sword and Shield",
  "Dual Blades",
  "Hammer",
  "Hunting Horn",
  "Lance",
  "Gunlance",
  "Switch Axe",
  "Charge Blade",
  "Insect Glaive",
  "Light Bowgun",
  "Heavy Bowgun",
  "Bow",
];

export function isGunner(weaponClass: WeaponClass): boolean {
  return weaponClass === "Light Bowgun" || weaponClass === "Heavy Bowgun" || weaponClass === "Bow";
}

/** Generic class icon recoloured by rarity, as in the game menus. */
export function weaponIcon(weaponClass: WeaponClass, rarity: number): string {
  return `weapons/${weaponClass.toLowerCase().replace(/ /g, "-")}-${rarity}`;
}
