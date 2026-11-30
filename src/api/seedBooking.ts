import type { Booking } from "@/features/booking/schemas"

export const SEED_ID = "demo"

const TIME_ZONE = "Europe/Berlin"

/** 10:00 in Berlin, one week ahead. Weekends move on to Monday. */
export function seedStartsAt(now: Date): string {
  // Swedish formatting is YYYY-MM-DD.
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
  }).format(now)

  // 09:00 UTC is 10:00 or 11:00 in Berlin, well after a clock change at 01:00 UTC.
  const day = new Date(`${today}T09:00:00Z`)
  day.setUTCDate(day.getUTCDate() + 7)
  if (day.getUTCDay() === 6) day.setUTCDate(day.getUTCDate() + 2)
  if (day.getUTCDay() === 0) day.setUTCDate(day.getUTCDate() + 1)

  // "GMT+01:00" in winter, "GMT+02:00" in summer.
  const offset = new Intl.DateTimeFormat("en", {
    timeZone: TIME_ZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(day)
    .find(({ type }) => type === "timeZoneName")
    ?.value.replace("GMT", "")

  return `${day.toISOString().slice(0, 10)}T10:00:00${offset}`
}

export function createSeedBooking(now = new Date()): Booking {
  return {
    id: SEED_ID,
    reference: "DH-4827",
    startsAt: seedStartsAt(now),
    staffName: "Jana Vogel",
    store: {
      name: "Demo Hörakustik",
      street: "Musterstraße 12",
      city: "10115 Berlin",
    },
    answers: {},
    durationMinutes: 60,
  }
}
