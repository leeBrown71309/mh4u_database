import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

export const ROOT_DIR = join(import.meta.dirname, "..", "..");
export const SOURCES_DIR = join(ROOT_DIR, "sources");
export const PUBLIC_DIR = join(ROOT_DIR, "public");
export const DATA_OUT_DIR = join(PUBLIC_DIR, "data");
export const IMG_OUT_DIR = join(PUBLIC_DIR, "img");

export function sha256(buffer: Uint8Array): string {
  return createHash("sha256").update(buffer).digest("hex");
}

/** Runs a command synchronously and fails loudly, so a broken pipeline never writes partial data. */
export function run(command: string, args: string[]): string {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed:\n${result.stderr}`);
  }
  return result.stdout;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
