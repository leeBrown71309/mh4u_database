import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { useSetUrlParams } from "@/lib/hooks";
import { isGunner } from "@/features/weapons/weapon-utils";
import {
  BUILD_PARAMS,
  buildHunter,
  cleanBuild,
  hasBuildParams,
  parseBuild,
  resolveBuild,
  serializeBuild,
  type Build,
  type BuildData,
  type BuildHunter,
  type ResolvedPiece,
} from "./build";

const SAVED_BUILD_KEY = "mh4u.builder.last";

export interface BuildState {
  build: Build;
  pieces: ResolvedPiece[];
  hunter: BuildHunter;
  data: BuildData;
  /** Query parameters that describe `next`, cleaned of what cannot be worn. */
  updatesFor: (next: Build) => Record<string, string | null>;
  save: (next: Build) => void;
}

/** The build lives in the query string: reload, back/forward and shared links all keep it. */
export function useBuild(): BuildState {
  const [params] = useSearchParams();
  const setUrlParams = useSetUrlParams();
  const weapons = useDataset("weapons");
  const armor = useDataset("armor");
  const decorations = useDataset("decorations");

  const data = useMemo<BuildData>(
    () => ({ weapons: byId(weapons), armor: byId(armor), decorations: byId(decorations) }),
    [weapons, armor, decorations],
  );
  const build = useMemo(() => parseBuild(params), [params]);
  const pieces = useMemo(() => resolveBuild(build, data), [build, data]);
  const hunter = buildHunter(build, data, (weapon) => isGunner(weapon.class));

  const updatesFor = useCallback(
    (next: Build) => serializeBuild(cleanBuild(next, resolveBuild(next, data))),
    [data],
  );
  const save = useCallback((next: Build) => setUrlParams(updatesFor(next)), [setUrlParams, updatesFor]);

  return { build, pieces, hunter, data, updatesFor, save };
}

/** Query string of the last build of the builder, if any. */
export function readSavedBuild(): string | null {
  try {
    return localStorage.getItem(SAVED_BUILD_KEY);
  } catch {
    return null;
  }
}

/**
 * Keeps the last build on the device: opening the builder from the menu brings it back instead of
 * an empty page. A link that carries a build always wins over the saved one.
 */
export function useSavedBuild(): void {
  const [params, setParams] = useSearchParams();
  const arriving = useRef(true);
  const restoreChecked = useRef(false);

  // Only on arrival: clearing the build later must not bring the saved one back. (`setParams`
  // changes with every URL change, so the effect re-runs; the ref keeps it to the first run.)
  useEffect(() => {
    if (restoreChecked.current) return;
    restoreChecked.current = true;
    if (hasBuildParams(params)) return;
    const saved = readSavedBuild();
    if (saved) setParams(new URLSearchParams(saved), { replace: true, preventScrollReset: true });
  }, [params, setParams]);

  const buildQuery = useMemo(() => {
    const kept = new URLSearchParams();
    for (const key of BUILD_PARAMS) {
      const value = params.get(key);
      if (value !== null) kept.set(key, value);
    }
    return kept.toString();
  }, [params]);

  useEffect(() => {
    // The empty query of the arrival is not a cleared build: the saved one is being restored.
    if (arriving.current) {
      arriving.current = false;
      if (!buildQuery) return;
    }
    try {
      if (buildQuery) localStorage.setItem(SAVED_BUILD_KEY, buildQuery);
      else localStorage.removeItem(SAVED_BUILD_KEY);
    } catch {
      // Private mode or full storage: the build still lives in the URL.
    }
  }, [buildQuery]);
}
