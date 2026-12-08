import type { Armor } from "@/data/schema";

/** Generic slot icon recoloured by rarity, as in the game menus. */
export function armorIcon(armor: Pick<Armor, "slot" | "rarity">): string {
  return `armor/${armor.slot}-${armor.rarity}`;
}
