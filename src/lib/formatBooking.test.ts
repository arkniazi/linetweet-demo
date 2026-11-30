import { afterEach, describe, expect, test, vi } from "vitest"

import { formatDate, formatTimeRange } from "@/lib/formatBooking"

afterEach(() => vi.unstubAllEnvs())

describe("formatDate", () => {
  test("is a full date in each language", () => {
    const startsAt = "2026-12-08T10:00:00+01:00"
    // Intl decides on the comma after the weekday.
    expect(formatDate(startsAt, "en")).toMatch(/^Tuesday,? 8 December 2026$/)
    expect(formatDate(startsAt, "de")).toBe("Dienstag, 8. Dezember 2026")
  })

  test("is the Berlin date when UTC is still on the day before", () => {
    expect(formatDate("2026-12-07T23:30:00Z", "de")).toBe(
      "Dienstag, 8. Dezember 2026"
    )
  })
})

describe("formatTimeRange", () => {
  test.each([
    ["30 minutes", "2026-12-08T10:00:00+01:00", 30, "10:00–10:30"],
    ["60 minutes", "2026-12-08T10:00:00+01:00", 60, "10:00–11:00"],
    ["single-digit hour", "2026-12-08T09:30:00+01:00", 60, "09:30–10:30"],
    ["midnight as 00", "2026-12-08T23:30:00+01:00", 30, "23:30–00:00"],
    ["summer time from UTC", "2026-07-08T08:00:00Z", 60, "10:00–11:00"],
    ["winter time from UTC", "2026-12-08T09:00:00Z", 60, "10:00–11:00"],
    ["across the spring change", "2026-03-29T00:30:00Z", 60, "01:30–03:30"],
    ["after the spring change", "2026-03-29T08:00:00Z", 60, "10:00–11:00"],
    ["before the autumn change", "2026-10-24T08:00:00Z", 60, "10:00–11:00"],
    ["after the autumn change", "2026-10-25T09:00:00Z", 60, "10:00–11:00"],
  ])("%s", (_name, startsAt, minutes, expected) => {
    expect(formatTimeRange(startsAt, minutes)).toBe(expected)
  })
})

test.each(["America/New_York", "Asia/Tokyo"])(
  "a viewer in %s sees Berlin time",
  async (timeZone) => {
    vi.stubEnv("TZ", timeZone)
    vi.resetModules() // the formatters are created at module load
    const fresh = await import("@/lib/formatBooking")
    const startsAt = "2026-12-08T10:00:00+01:00"

    expect(new Date(startsAt).getHours()).not.toBe(10) // the stub took effect
    expect(fresh.formatTimeRange(startsAt, 60)).toBe("10:00–11:00")
    expect(fresh.formatDate(startsAt, "de")).toBe("Dienstag, 8. Dezember 2026")
  }
)
