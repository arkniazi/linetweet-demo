import type { Locale } from "@/i18n"

/** British English, because the store writes dates the European way. */
const FORMAT_LOCALE: Record<Locale, string> = { en: "en-GB", de: "de-DE" }

export function createFormat(locale: Locale) {
  const tag = FORMAT_LOCALE[locale]
  const number = new Intl.NumberFormat(tag)
  const percent = new Intl.NumberFormat(tag, {
    style: "percent",
    maximumFractionDigits: 0,
  })
  const date = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Berlin",
  })

  return {
    number: (value: number) => number.format(value),
    percent: (value: number) => percent.format(value),
    dateRange: (from: number, to: number) => date.formatRange(from, to),
    /** English and German only tell one from every other whole number. */
    plural: (count: number): "one" | "other" => (count === 1 ? "one" : "other"),
  }
}
export type Format = ReturnType<typeof createFormat>
