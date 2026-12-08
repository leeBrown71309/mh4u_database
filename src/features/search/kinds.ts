import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import type { EntityKind } from "@/data/schema";

export const KIND_LABELS: Record<EntityKind, MessageDescriptor> = {
  monster: msg`Monster`,
  item: msg`Item`,
  weapon: msg`Weapon`,
  armor: msg`Armor`,
  decoration: msg`Decoration`,
  skill: msg`Skill`,
  quest: msg`Quest`,
  location: msg`Location`,
};

export const KIND_FILTERS: { value: "all" | EntityKind; label: MessageDescriptor }[] = [
  { value: "all", label: msg`All` },
  { value: "monster", label: msg`Monsters` },
  { value: "item", label: msg`Items` },
  { value: "quest", label: msg`Quests` },
  { value: "weapon", label: msg`Weapons` },
  { value: "armor", label: msg`Armor` },
  { value: "decoration", label: msg`Decorations` },
  { value: "skill", label: msg`Skills` },
  { value: "location", label: msg`Locations` },
];
