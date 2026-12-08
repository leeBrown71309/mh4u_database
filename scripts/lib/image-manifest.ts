import { readdirSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { DATA_OUT_DIR, IMG_OUT_DIR } from "./util.ts";

/**
 * Writes `data/images.json`, the list of every icon path (relative to `img/`, no extension).
 * The settings page uses it to download all images at once for offline use. It lives with the data
 * files so the service worker precaches it and refreshes it with each release.
 */
export function writeImageManifest(): number {
  const paths: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".webp")) {
        paths.push(relative(IMG_OUT_DIR, full).split(sep).join("/").replace(/\.webp$/, ""));
      }
    }
  };
  walk(IMG_OUT_DIR);
  paths.sort();
  writeFileSync(join(DATA_OUT_DIR, "images.json"), JSON.stringify(paths));
  return paths.length;
}
