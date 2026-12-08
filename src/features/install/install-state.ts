import { useSyncExternalStore } from "react";

/**
 * Install state of the PWA, shared by the welcome popup and the settings page.
 *
 * Chromium browsers (Android, Windows, macOS, ChromeOS) fire `beforeinstallprompt` once the app is
 * installable; the event is kept so a button can open the browser's install dialog later.
 * Safari on iPhone/iPad has no such event: users add the app from the Share menu, so the UI shows
 * instructions instead.
 */

/** Chromium-only event, not in the DOM typings. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallMode =
  /** Already running as an installed app. */
  | "installed"
  /** The browser can show its install dialog. */
  | "prompt"
  /** iPhone / iPad: manual "Add to Home Screen" from the Share menu. */
  | "ios"
  /** Installation is not offered by this browser (or not yet). */
  | "unavailable";

const DISMISSED_KEY = "mh4u.install.dismissedAt";
/** After "Later", the popup stays hidden this long; settings still offer installation. */
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
let snapshot: InstallMode = "unavailable";

function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || matchMedia("(display-mode: standalone)").matches;
}

function isIos(): boolean {
  const userAgent = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support tells them apart.
  return /iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1);
}

function computeMode(): InstallMode {
  if (installedNow || isStandalone()) return "installed";
  if (deferredPrompt) return "prompt";
  if (isIos()) return "ios";
  return "unavailable";
}

function notify() {
  snapshot = computeMode();
  listeners.forEach((listener) => listener());
}

/**
 * Must run before React renders: the browser may fire `beforeinstallprompt` right after load,
 * and a listener added later by a component would miss it.
 */
export function listenForInstallPrompt(): void {
  snapshot = computeMode();
  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep the event for our own button instead of the browser's mini-infobar.
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installedNow = true;
    notify();
  });
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
  );
}

/** Opens the browser's install dialog. Resolves to true when the user accepted. */
export async function promptInstall(): Promise<boolean> {
  const event = deferredPrompt;
  if (!event) return false;
  // A prompt event can be used only once, whatever the answer.
  deferredPrompt = null;
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome === "accepted";
  } catch (error) {
    console.error("The install dialog could not be opened", error);
    return false;
  } finally {
    notify();
  }
}

export function isInstallSnoozed(): boolean {
  const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY));
  return Number.isFinite(dismissedAt) && Date.now() - dismissedAt < SNOOZE_MS;
}

export function snoozeInstall(): void {
  localStorage.setItem(DISMISSED_KEY, String(Date.now()));
}
