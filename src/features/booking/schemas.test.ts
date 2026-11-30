import { describe, expect, test } from "vitest"

import {
  answersSchema,
  bookingPatchSchema,
  bookingSchema,
} from "@/features/booking/schemas"

const booking = {
  id: "demo",
  reference: "DH-4827",
  startsAt: "2026-12-08T10:00:00+01:00",
  staffName: "Jana Vogel",
  store: {
    name: "Demo Hörakustik",
    street: "Musterstraße 12",
    city: "10115 Berlin",
  },
  answers: {},
  durationMinutes: 60,
}

describe("answersSchema", () => {
  test("accepts no answers and partial answers", () => {
    expect(answersSchema.parse({})).toEqual({})
    expect(answersSchema.parse({ need: "full" })).toEqual({ need: "full" })
  })

  test.each([
    ["unknown value", { need: "maybe" }],
    ["not sure where it is not offered", { wearsHearingAids: "notSure" }],
    ["unknown question", { age: "70" }],
    ["null", { need: null }],
  ])("rejects %s", (_name, value) => {
    expect(answersSchema.safeParse(value).success).toBe(false)
  })
})

describe("bookingPatchSchema", () => {
  test("accepts 30 minutes when the answers qualify", () => {
    const patch = { answers: { need: "quick" }, durationMinutes: 30 }
    expect(bookingPatchSchema.parse(patch)).toEqual(patch)
  })

  test("accepts 60 minutes for qualifying answers, because the customer may keep it", () => {
    const patch = { answers: { need: "quick" }, durationMinutes: 60 }
    expect(bookingPatchSchema.safeParse(patch).success).toBe(true)
  })

  test("rejects 30 minutes the answers do not earn", () => {
    const result = bookingPatchSchema.safeParse({
      answers: {},
      durationMinutes: 30,
    })
    expect(result.error?.issues[0]?.path).toEqual(["durationMinutes"])
  })

  test.each([
    ["another duration", { answers: {}, durationMinutes: 45 }],
    ["a numeric string", { answers: {}, durationMinutes: "60" }],
    ["missing answers", { durationMinutes: 60 }],
    ["extra fields", { answers: {}, durationMinutes: 60, staffName: "X" }],
  ])("rejects %s", (_name, value) => {
    expect(bookingPatchSchema.safeParse(value).success).toBe(false)
  })
})

describe("bookingSchema", () => {
  test("accepts a valid booking", () => {
    expect(bookingSchema.safeParse(booking).success).toBe(true)
  })

  test("rejects a start time without an offset", () => {
    expect(
      bookingSchema.safeParse({ ...booking, startsAt: "2026-12-08T10:00:00" })
        .success
    ).toBe(false)
  })
})
