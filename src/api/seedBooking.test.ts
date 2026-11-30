import { expect, test } from "vitest"

import { createSeedBooking, seedStartsAt } from "@/api/seedBooking"
import { bookingSchema } from "@/features/booking/schemas"

test.each([
  ["winter", "2026-11-30T12:00:00Z", "2026-12-07T10:00:00+01:00"],
  ["summer", "2026-07-01T12:00:00Z", "2026-07-08T10:00:00+02:00"],
  ["Saturday", "2026-12-05T12:00:00Z", "2026-12-14T10:00:00+01:00"],
  ["Sunday", "2026-12-06T12:00:00Z", "2026-12-14T10:00:00+01:00"],
  ["DST starts", "2026-03-23T12:00:00Z", "2026-03-30T10:00:00+02:00"],
  ["DST ends", "2026-10-18T12:00:00Z", "2026-10-26T10:00:00+01:00"],
  ["next day in Berlin", "2026-07-01T22:30:00Z", "2026-07-09T10:00:00+02:00"],
])("one week ahead at 10:00 in Berlin: %s", (_name, now, expected) => {
  expect(seedStartsAt(new Date(now))).toBe(expected)
})

test("the seed is a valid booking with the safe duration", () => {
  const seed = createSeedBooking()
  expect(bookingSchema.parse(seed)).toEqual(seed)
  expect(seed).toMatchObject({ id: "demo", answers: {}, durationMinutes: 60 })
})
