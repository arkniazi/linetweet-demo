import type { Locale } from "@/i18n"

// The appointment happens in Berlin, so it is shown in Berlin time wherever the customer opens the page.
const TIME_ZONE = "Europe/Berlin"

const dateFormats: Record<Locale, Intl.DateTimeFormat> = {
  en: dateFormat("en-GB"),
  de: dateFormat("de-DE"),
}

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

function dateFormat(tag: string) {
  return new Intl.DateTimeFormat(tag, {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

export function formatDate(startsAt: string, locale: Locale): string {
  return dateFormats[locale].format(new Date(startsAt))
}

/** "10:00–11:00", the same in every language. */
export function formatTimeRange(startsAt: string, minutes: number): string {
  const start = new Date(startsAt)
  const end = new Date(start.getTime() + minutes * 60_000)
  return `${timeFormat.format(start)}–${timeFormat.format(end)}`
}
