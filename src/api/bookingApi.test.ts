import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ApiError, getBooking, updateBooking } from "@/api/bookingApi"
import { resetMockConfig, setMockConfig } from "@/api/mockConfig"
import { handleRequest } from "@/api/mockServer"
import { createSeedBooking } from "@/api/seedBooking"
import type { BookingPatch } from "@/features/booking/schemas"

const STORAGE_KEY = "hearing-test-demo:booking"
const quick: BookingPatch = { answers: { need: "quick" }, durationMinutes: 30 }

beforeEach(() => {
  setMockConfig({ failureRate: 0, minLatencyMs: 0, maxLatencyMs: 0 })
})
afterEach(resetMockConfig)

describe("requests", () => {
  test("returns the seeded booking", async () => {
    expect(await getBooking("demo")).toEqual(createSeedBooking())
  })

  test("keeps an update across requests", async () => {
    const updated = await updateBooking("demo", quick)
    expect(updated).toEqual({ ...createSeedBooking(), ...quick })
    expect(await getBooking("demo")).toEqual(updated)
  })

  test("a patch replaces the whole answer set", async () => {
    await updateBooking("demo", quick)
    await updateBooking("demo", { answers: {}, durationMinutes: 60 })
    expect((await getBooking("demo")).answers).toEqual({})
  })

  test("rejects an unknown booking with its status", async () => {
    const error: unknown = await getBooking("other").catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, message: "Booking not found" })
  })

  test("does not send 30 minutes the answers do not earn", async () => {
    await expect(
      updateBooking("demo", { answers: {}, durationMinutes: 30 })
    ).rejects.toThrow("Answers do not qualify")
  })

  test("a failed update writes nothing", async () => {
    const before = await getBooking("demo")

    setMockConfig({ failureRate: 1, failOn: ["PATCH"] })
    await expect(updateBooking("demo", quick)).rejects.toMatchObject({
      status: 503,
    })
    expect(await getBooking("demo")).toEqual(before)
  })

  test("failures can be limited to loading", async () => {
    setMockConfig({ failureRate: 1, failOn: ["GET"] })
    await expect(getBooking("demo")).rejects.toMatchObject({ status: 503 })
    await expect(updateBooking("demo", quick)).resolves.toMatchObject(quick)
  })

  test("fails below the failure rate and succeeds at it", async () => {
    setMockConfig({ failureRate: 0.05, random: () => 0.049 })
    await expect(getBooking("demo")).rejects.toBeInstanceOf(ApiError)
    setMockConfig({ random: () => 0.05 })
    await expect(getBooking("demo")).resolves.toMatchObject({ id: "demo" })
  })
})

describe("server validation, with the client bypassed", () => {
  test.each([
    ["unearned 30 minutes", { answers: {}, durationMinutes: 30 }],
    ["an unknown answer", { answers: { need: "maybe" }, durationMinutes: 60 }],
    ["an unknown field", { ...quick, staffName: "Someone else" }],
    ["a missing body", undefined],
  ])("%s is a 400 and writes nothing", async (_name, body) => {
    const before = await getBooking("demo")
    const response = await handleRequest({ method: "PATCH", id: "demo", body })
    expect(response.status).toBe(400)
    expect(await getBooking("demo")).toEqual(before)
  })

  test.each(["", "../demo", undefined])("id %j is a 400", async (id) => {
    const response = await handleRequest({ method: "GET", id })
    expect(response.status).toBe(400)
  })
})

describe("storage", () => {
  test.each([
    ["broken JSON", "{"],
    ["an outdated shape", JSON.stringify({ id: "demo", duration: 45 })],
    [
      "a past booking",
      JSON.stringify({
        ...createSeedBooking(),
        ...quick,
        startsAt: "2020-01-07T10:00:00+01:00",
      }),
    ],
  ])("%s is replaced by a fresh seed", async (_name, stored) => {
    localStorage.setItem(STORAGE_KEY, stored)
    expect(await getBooking("demo")).toEqual(createSeedBooking())
  })

  test("keeps a stored upcoming booking", async () => {
    const stored = { ...createSeedBooking(), ...quick }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
    expect(await getBooking("demo")).toEqual(stored)
  })

  test("works in memory when localStorage throws", async () => {
    const deny = () => {
      throw new DOMException("denied", "SecurityError")
    }
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(deny)
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(deny)

    const updated = await updateBooking("demo", quick)
    expect(updated).toMatchObject(quick)
    expect(await getBooking("demo")).toEqual(updated)
  })
})
