/**
 * Downloads the raw, pinned inputs of the data pipeline into `sources/` (git-ignored).
 *
 * - MH4U Database Android app (Gathering Hall Studios fork, MIT): SQLite database + icon assets.
 * - CrimsonNynja/monster-hunter-DB (MIT): monster classification and hunter's notes.
 *
 * Every input is pinned to a commit and the database is checked against a known SHA-256,
 * so two runs always produce the same data.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
import { SOURCES_DIR, sha256, run } from "./lib/util.ts";

const MH4U_REPO = "https://github.com/gatheringhallstudios/MonsterHunter4UDatabase.git";
const MH4U_COMMIT = "62bf6ce53476acd1699c4d98d3f1aace7f371238";
const MH4U_DB_SHA256 = "014086b78895e364c476cc14041054fff376fc6b8f8208252674eefaec480051";
const MHDB_COMMIT = "566883a729757a83b596b6ba9963132a9d19afca";
const MHDB_URL = `https://raw.githubusercontent.com/CrimsonNynja/monster-hunter-DB/${MHDB_COMMIT}/monsters.json`;

async function fetchAndroidApp(): Promise<void> {
  const repoDir = join(SOURCES_DIR, "mh4u-android");
  if (!existsSync(repoDir)) {
    run("git", ["clone", "--filter=blob:none", "--sparse", "--no-checkout", MH4U_REPO, repoDir]);
    run("git", ["-C", repoDir, "sparse-checkout", "set", "app/src/main/assets"]);
    run("git", ["-C", repoDir, "checkout", MH4U_COMMIT]);
  }
  const head = run("git", ["-C", repoDir, "rev-parse", "HEAD"]).trim();
  if (head !== MH4U_COMMIT) throw new Error(`Unexpected MH4U Database commit ${head}`);

  const dbPath = join(SOURCES_DIR, "mh4u.db");
  if (!existsSync(dbPath)) {
    const zip = readFileSync(join(repoDir, "app/src/main/assets/databases/mh4u.db.zip"));
    const entries = unzipSync(new Uint8Array(zip));
    const db = entries["mh4u.db"];
    if (!db) throw new Error("mh4u.db not found in the zip archive");
    writeFileSync(dbPath, db);
  }
  const digest = sha256(readFileSync(dbPath));
  if (digest !== MH4U_DB_SHA256) throw new Error(`mh4u.db checksum mismatch: ${digest}`);
  console.log("MH4U Database: ok");
}

async function fetchMonsterHunterDb(): Promise<void> {
  const target = join(SOURCES_DIR, "monster-hunter-db.json");
  if (existsSync(target)) return;
  const response = await fetch(MHDB_URL);
  if (!response.ok) throw new Error(`monster-hunter-DB download failed: HTTP ${response.status}`);
  writeFileSync(target, await response.text());
  console.log("monster-hunter-DB: ok");
}

mkdirSync(SOURCES_DIR, { recursive: true });
await fetchAndroidApp();
await fetchMonsterHunterDb();
