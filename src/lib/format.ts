/** Number formatting that follows the active language (1 234 in French, 1,234 in English). */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatPercent(value: number, locale: string): string {
  return `${formatNumber(value, locale)}${locale === "fr" ? " %" : "%"}`;
}

export function formatSigned(value: number, locale: string): string {
  return value > 0 ? `+${formatNumber(value, locale)}` : formatNumber(value, locale);
}
