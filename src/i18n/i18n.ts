import { i18n } from "@lingui/core";

export const LOCALES = ["fr", "en"] as const;
export type AppLocale = (typeof LOCALES)[number];

const STORAGE_KEY = "mh4u.locale";

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Saved choice first, then the browser language, English otherwise. */
export function detectLocale(): AppLocale {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (isAppLocale(saved)) return saved;
  return navigator.languages.some((language) => language.toLowerCase().startsWith("fr")) ? "fr" : "en";
}

export async function activateLocale(locale: AppLocale): Promise<void> {
  const { messages } = await import(`../locales/${locale}/messages.po`);
  i18n.load(locale, messages);
  i18n.activate(locale);
  localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.lang = locale;
}
