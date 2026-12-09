import { createBrowserRouter, type RouteObject } from "react-router";
import { loadDataset, type DatasetName } from "@/data/store";
import { RootLayout } from "./RootLayout";
import { RouteError } from "./RouteError";

type PageModule = { default: React.ComponentType };

/**
 * Lazy route whose code and data files download in parallel: the datasets the page needs start
 * loading as soon as navigation begins, instead of after the page code arrives.
 */
function page(importPage: () => Promise<PageModule>, datasets: DatasetName[] = []): Pick<RouteObject, "lazy"> {
  return {
    lazy: async () => {
      // Data failures are reported by the page itself (with a retry), not by the route loader.
      // Every page resolves names and icons through the global index.
      const names: DatasetName[] = ["index", ...datasets];
      names.forEach((name) => loadDataset(name).catch(() => undefined));
      const module = await importPage();
      return { Component: module.default };
    },
  };
}

const routes: RouteObject[] = [
  {
    path: "/",
    Component: RootLayout,
    ErrorBoundary: RouteError,
    children: [
      { index: true, ...page(() => import("@/features/home/HomePage")) },
      { path: "monsters", ...page(() => import("@/features/monsters/MonsterListPage"), ["monsters"]) },
      {
        path: "monsters/:id",
        ...page(() => import("@/features/monsters/MonsterDetailPage"), ["monsters", "drops", "quests", "locations"]),
      },
      { path: "items", ...page(() => import("@/features/items/ItemListPage"), ["items"]) },
      {
        path: "items/:id",
        ...page(() => import("@/features/items/ItemDetailPage"), [
          "items",
          "drops",
          "gathering",
          "quest-rewards",
          "combining",
          "usage",
          "misc",
        ]),
      },
      { path: "combinations", ...page(() => import("@/features/items/CombinationsPage"), ["combining"]) },
      { path: "weapons", ...page(() => import("@/features/weapons/WeaponListPage"), ["weapons"]) },
      { path: "weapons/:id", ...page(() => import("@/features/weapons/WeaponDetailPage"), ["weapons", "misc"]) },
      { path: "armor", ...page(() => import("@/features/armor/ArmorListPage"), ["armor", "skills"]) },
      { path: "armor/:id", ...page(() => import("@/features/armor/ArmorDetailPage"), ["armor", "skills"]) },
      { path: "decorations", ...page(() => import("@/features/decorations/DecorationListPage"), ["decorations", "skills"]) },
      {
        path: "decorations/:id",
        ...page(() => import("@/features/decorations/DecorationDetailPage"), ["decorations", "skills"]),
      },
      { path: "skills", ...page(() => import("@/features/skills/SkillListPage"), ["skills"]) },
      {
        path: "skills/:id",
        ...page(() => import("@/features/skills/SkillDetailPage"), ["skills", "armor", "decorations"]),
      },
      {
        path: "builder",
        ...page(() => import("@/features/builder/BuilderPage"), ["weapons", "armor", "decorations", "skills"]),
      },
      {
        path: "set-search",
        ...page(() => import("@/features/builder/SetSearchPage"), ["armor", "decorations", "skills"]),
      },
      { path: "quests", ...page(() => import("@/features/quests/QuestListPage"), ["quests"]) },
      { path: "quests/:id", ...page(() => import("@/features/quests/QuestDetailPage"), ["quests", "quest-rewards"]) },
      { path: "locations", ...page(() => import("@/features/locations/LocationListPage"), ["locations"]) },
      {
        path: "locations/:id",
        ...page(() => import("@/features/locations/LocationDetailPage"), ["locations", "monsters", "gathering"]),
      },
      { path: "horn", ...page(() => import("@/features/village/HornPage"), ["misc"]) },
      { path: "canteen", ...page(() => import("@/features/village/CanteenPage"), ["misc"]) },
      { path: "trades", ...page(() => import("@/features/village/TradesPage"), ["misc"]) },
      { path: "settings", ...page(() => import("@/features/settings/SettingsPage"), ["meta"]) },
      { path: "*", ...page(() => import("./NotFoundPage")) },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  // Same build served from "/" locally or from "/<repo>/" on GitHub Pages.
  basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/",
});
