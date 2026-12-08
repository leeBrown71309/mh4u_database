import { useState } from "react";
import { useLingui } from "@lingui/react/macro";
import { activateLocale, LOCALES, type AppLocale } from "@/i18n/i18n";

/** FR / EN toggle, always visible: switching language mid-session is a core use case. */
export function LanguageSwitch() {
  const { t, i18n } = useLingui();
  const [pending, setPending] = useState(false);
  const change = async (locale: AppLocale) => {
    if (locale === i18n.locale || pending) return;
    setPending(true);
    try {
      await activateLocale(locale);
    } finally {
      setPending(false);
    }
  };
  return (
    <div role="radiogroup" aria-label={t`Language`} className="flex rounded-lg bg-surface-2 p-0.5">
      {LOCALES.map((locale) => {
        const active = i18n.locale === locale;
        return (
          <button
            key={locale}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => change(locale)}
            className={`pressable h-7 rounded-md px-2.5 font-mono text-xs font-semibold uppercase ${
              active ? "bg-surface text-fg shadow-sm" : "text-faint hover:text-fg"
            }`}
          >
            {locale}
          </button>
        );
      })}
    </div>
  );
}
