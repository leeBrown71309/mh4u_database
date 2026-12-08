import type { EntityKind } from "./schema";

const ROUTE_BY_KIND: Record<EntityKind, string> = {
  monster: "monsters",
  item: "items",
  weapon: "weapons",
  armor: "armor",
  decoration: "decorations",
  skill: "skills",
  quest: "quests",
  location: "locations",
};

export function entityHref(kind: EntityKind, id: number): string {
  return `/${ROUTE_BY_KIND[kind]}/${id}`;
}

export function imageUrl(path: string): string {
  return `${import.meta.env.BASE_URL}img/${path}.webp`;
}
