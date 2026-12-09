import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import {
  ArrowsLeftRight,
  CookingPot,
  Diamond,
  Flask,
  GearSix,
  Hammer,
  House,
  ListMagnifyingGlass,
  MapTrifold,
  MusicNotes,
  Package,
  PawPrint,
  Scroll,
  Shield,
  Sparkle,
  Sword,
  type Icon,
} from "@phosphor-icons/react";

export interface NavItem {
  to: string;
  label: MessageDescriptor;
  icon: Icon;
}

export interface NavGroup {
  label: MessageDescriptor;
  items: NavItem[];
}

export const HOME: NavItem = { to: "/", label: msg`Home`, icon: House };
export const SETTINGS: NavItem = { to: "/settings", label: msg`Settings`, icon: GearSix };

export const MONSTERS: NavItem = { to: "/monsters", label: msg`Monsters`, icon: PawPrint };
export const ITEMS: NavItem = { to: "/items", label: msg`Items`, icon: Package };
export const COMBINATIONS: NavItem = { to: "/combinations", label: msg`Combinations`, icon: Flask };
export const WEAPONS: NavItem = { to: "/weapons", label: msg`Weapons`, icon: Sword };
export const ARMOR: NavItem = { to: "/armor", label: msg`Armor`, icon: Shield };
export const DECORATIONS: NavItem = { to: "/decorations", label: msg`Decorations`, icon: Diamond };
export const SKILLS: NavItem = { to: "/skills", label: msg`Skills`, icon: Sparkle };
export const BUILDER: NavItem = { to: "/builder", label: msg`Set builder`, icon: Hammer };
export const SET_SEARCH: NavItem = { to: "/set-search", label: msg`Set search`, icon: ListMagnifyingGlass };
export const QUESTS: NavItem = { to: "/quests", label: msg`Quests`, icon: Scroll };
export const LOCATIONS: NavItem = { to: "/locations", label: msg`Locations`, icon: MapTrifold };
export const HORN: NavItem = { to: "/horn", label: msg`Horn melodies`, icon: MusicNotes };
export const CANTEEN: NavItem = { to: "/canteen", label: msg`Canteen`, icon: CookingPot };
export const TRADES: NavItem = { to: "/trades", label: msg`Trades`, icon: ArrowsLeftRight };

/** Sidebar and "More" sheet, grouped the way players think about the game. */
export const NAV_GROUPS: NavGroup[] = [
  { label: msg`Hunt`, items: [MONSTERS, QUESTS, LOCATIONS] },
  { label: msg`Materials`, items: [ITEMS, COMBINATIONS, TRADES] },
  { label: msg`Equipment`, items: [BUILDER, SET_SEARCH, WEAPONS, ARMOR, DECORATIONS, SKILLS] },
  { label: msg`Village`, items: [CANTEEN, HORN] },
];

/** The four most used sections get a bottom tab on phones; everything else is under "More". */
export const MOBILE_TABS: NavItem[] = [HOME, MONSTERS, ITEMS, QUESTS];
