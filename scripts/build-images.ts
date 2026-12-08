/**
 * Converts the Android app icons into small WebP files in `public/img/`.
 *
 * Icons are displayed at 24-64 CSS px, so they are stored at 2x their largest display size:
 * small enough to load fast on mobile, large enough to stay recognisable on high-density screens.
 * Every icon referenced by the data files is checked at the end.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import sharp from "sharp";
import { DATA_OUT_DIR, IMG_OUT_DIR, PUBLIC_DIR, SOURCES_DIR } from "./lib/util.ts";
import { iconSlug, slugify } from "./lib/parse.ts";
import { writeImageManifest } from "./lib/image-manifest.ts";
import type { IndexEntry, Location, Monster } from "../src/data/schema.ts";

const ASSETS_DIR = join(SOURCES_DIR, "mh4u-android", "app", "src", "main", "assets");
const WEBP = { quality: 80, alphaQuality: 90, effort: 6 } as const;

const SIZE = { item: 64, gear: 64, monster: 128, ui: 48, map: 1000, mapMini: 96 } as const;

let written = 0;
let bytes = 0;

async function toWebp(source: string, target: string, size: number, mode: "square" | "width"): Promise<void> {
  mkdirSync(join(target, ".."), { recursive: true });
  const image = sharp(source).ensureAlpha();
  const resized =
    mode === "square"
      ? image.resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, withoutEnlargement: true })
      : image.resize({ width: size, withoutEnlargement: true });
  const info = await resized.webp(WEBP).toFile(target);
  written += 1;
  bytes += info.size;
}

const pngs = (dir: string) => readdirSync(dir).filter((file) => /\.(png|jpg)$/i.test(file));

async function buildItems() {
  const dir = join(ASSETS_DIR, "icons_items");
  for (const file of pngs(dir)) {
    await toWebp(join(dir, file), join(IMG_OUT_DIR, "items", `${iconSlug(file)}.webp`), SIZE.item, "square");
  }
}

/** icons_weapons/icons_great_sword/great_sword7.png -> weapons/great-sword-7.webp */
async function buildGear(group: "weapons" | "armor") {
  const root = join(ASSETS_DIR, `icons_${group}`);
  for (const folder of readdirSync(root).filter((name) => name.startsWith("icons_"))) {
    const kind = folder.replace(/^icons_/, "");
    for (const file of pngs(join(root, folder))) {
      const rarity = new RegExp(`^${kind}(\\d+)\\.png$`, "i").exec(file)?.[1];
      if (!rarity) continue;
      await toWebp(join(root, folder, file), join(IMG_OUT_DIR, group, `${slugify(kind)}-${rarity}.webp`), SIZE.gear, "square");
    }
  }
}

async function buildMonsters() {
  const dir = join(ASSETS_DIR, "icons_monster");
  for (const file of pngs(dir)) {
    await toWebp(join(dir, file), join(IMG_OUT_DIR, "monsters", `${iconSlug(file)}.webp`), SIZE.monster, "square");
  }
}

async function buildMaps() {
  const dir = join(ASSETS_DIR, "icons_location");
  for (const file of pngs(dir)) {
    const mini = file.includes("_mini");
    await toWebp(join(dir, file), join(IMG_OUT_DIR, "maps", `${iconSlug(file)}.webp`), mini ? SIZE.mapMini : SIZE.map, "width");
  }
}

/** Elements, statuses and horn notes used by the UI. */
async function buildUi() {
  const dir = join(ASSETS_DIR, "icons_monster_info");
  for (const file of pngs(dir)) {
    const name = basename(file).replace(/\.(png|jpg)$/i, "").replace(/\./g, "-");
    await toWebp(join(dir, file), join(IMG_OUT_DIR, "ui", `${slugify(name)}.webp`), SIZE.ui, "square");
  }
}

/** App icons: the Gore Magala icon (MH4U's flagship monster) on the app background colour. */
async function buildAppIcons() {
  const source = join(ASSETS_DIR, "icons_monster", "MH4U-Gore_Magala_Icon.png");
  const background = { r: 23, g: 23, b: 27, alpha: 1 };
  for (const size of [192, 512]) {
    const inner = Math.round(size * 0.7);
    const icon = await sharp(source).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background } })
      .composite([{ input: icon, gravity: "center" }])
      .png()
      .toFile(join(PUBLIC_DIR, `pwa-${size}.png`));
  }
  await sharp(source).resize(64, 64).png().toFile(join(PUBLIC_DIR, "favicon.png"));
  await sharp(join(PUBLIC_DIR, "pwa-192.png")).resize(180, 180).png().toFile(join(PUBLIC_DIR, "apple-touch-icon.png"));
}

function checkReferencedIcons() {
  const missing = new Set<string>();
  const expect = (path: string | undefined) => {
    if (path && !existsSync(join(IMG_OUT_DIR, `${path}.webp`))) missing.add(path);
  };
  const index = JSON.parse(readFileSync(join(DATA_OUT_DIR, "index.json"), "utf8")) as IndexEntry[];
  index.forEach((entry) => expect(entry.ic));
  (JSON.parse(readFileSync(join(DATA_OUT_DIR, "monsters.json"), "utf8")) as Monster[]).forEach((m) => expect(m.icon));
  (JSON.parse(readFileSync(join(DATA_OUT_DIR, "locations.json"), "utf8")) as Location[]).forEach((l) => expect(l.map));
  if (missing.size > 0) throw new Error(`Missing icons:\n${[...missing].join("\n")}`);
}

rmSync(IMG_OUT_DIR, { recursive: true, force: true });
await buildItems();
await buildGear("weapons");
await buildGear("armor");
await buildMonsters();
await buildMaps();
await buildUi();
await buildAppIcons();
checkReferencedIcons();
writeImageManifest();
console.log(`${written} images, ${(bytes / 1024).toFixed(0)} KB`);
