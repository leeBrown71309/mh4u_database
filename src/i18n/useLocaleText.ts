import { useMemo } from "react";
import { useLingui } from "@lingui/react";
import type { LocaleText } from "@/data/schema";
import type { AppLocale } from "./i18n";

export interface LocaleTextTools {
  locale: AppLocale;
  /** Text in the active language, English when no French source exists. */
  tr: (text: LocaleText | undefined) => string;
  /** The same text in the other language, when it differs (shown as a subtitle to help with guides). */
  other: (text: LocaleText | undefined) => string | undefined;
  /** True when French was requested but only English exists. */
  isFallback: (text: LocaleText | undefined) => boolean;
}

/** Stable until the language changes, so its functions can be memo dependencies. */
export function useLocaleText(): LocaleTextTools {
  const { i18n } = useLingui();
  const locale: AppLocale = i18n.locale === "fr" ? "fr" : "en";
  return useMemo(
    () => ({
      locale,
      tr: (text) => (text ? (locale === "fr" ? (text.fr ?? text.en) : text.en) : ""),
      other: (text) => {
        if (!text?.fr) return undefined;
        return locale === "fr" ? text.en : text.fr;
      },
      isFallback: (text) => locale === "fr" && !!text && !text.fr,
    }),
    [locale],
  );
}
