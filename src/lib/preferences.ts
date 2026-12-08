import { useSyncExternalStore } from "react";
import type { EntityKind } from "@/data/schema";

export type ThemeChoice = "system" | "light" | "dark";

const THEME_KEY = "mh4u.theme";
const RECENT_KEY = "mh4u.recent";
const RECENT_LIMIT = 12;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    // Corrupted or blocked storage: behave as a first visit instead of crashing.
    return fallback;
  }
}

/* ------------------------------------------------------------------ theme */

export function getThemeChoice(): ThemeChoice {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === "light" || saved === "dark" ? saved : "system";
}

export function applyTheme(choice: ThemeChoice): void {
  const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121215" : "#f5f5f7");
}

export function setThemeChoice(choice: ThemeChoice): void {
  localStorage.setItem(THEME_KEY, choice);
  applyTheme(choice);
  notify();
}

/* ------------------------------------------------------------------ recently viewed */

export interface RecentEntry {
  k: EntityKind;
  id: number;
}

export function getRecent(): RecentEntry[] {
  return readJson<RecentEntry[]>(RECENT_KEY, []);
}

export function pushRecent(entry: RecentEntry): void {
  const next = [entry, ...getRecent().filter((e) => !(e.k === entry.k && e.id === entry.id))].slice(0, RECENT_LIMIT);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  notify();
}

export function clearRecent(): void {
  localStorage.removeItem(RECENT_KEY);
  notify();
}

/* ------------------------------------------------------------------ subscription for React */

const listeners = new Set<() => void>();
let version = 0;
function notify() {
  version += 1;
  listeners.forEach((listener) => listener());
}

/** Re-renders the caller when a preference changes. Returns a change counter. */
export function usePreferencesVersion(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
  );
}
