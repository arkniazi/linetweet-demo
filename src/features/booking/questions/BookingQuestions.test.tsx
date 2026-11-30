import { QueryClientProvider } from "@tanstack/react-query"
import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { getBooking } from "@/api/bookingApi"
import { resetMockConfig, setMockConfig } from "@/api/mockConfig"
import { App } from "@/App"
import {
  resetAnalytics,
  startSession,
  useAnalyticsStore,
} from "@/features/analytics/store"
import { useLocaleStore } from "@/features/locale/localeStore"
import { createQueryClient } from "@/lib/queryClient"

beforeEach(() => {
  window.history.replaceState(null, "", "/")
  useLocaleStore.setState({ locale: "en" })
  setMockConfig({ failureRate: 0, minLatencyMs: 0, maxLatencyMs: 0 })
  resetAnalytics()
  startSession()
})
afterEach(resetMockConfig)

async function openPage() {
  const view = render(
    <QueryClientProvider client={createQueryClient()}>
      <App />
    </QueryClientProvider>
  )
  await screen.findByRole("form", { name: "Help us prepare" })
  return view
}

const choose = (label: string) =>
  userEvent.click(screen.getByRole("radio", { name: label }))
const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }))
const notice = () =>
  within(screen.getByRole("form")).getByRole("status").textContent
const summary = () => screen.getByRole("region", { name: "Your appointment" })
const tracked = () =>
  useAnalyticsStore.getState().events.map((event) => event.type)
const failSaves = () => setMockConfig({ failureRate: 1, failOn: ["PATCH"] })

async function expectSaved(durationMinutes: 30 | 60, answers: object) {
  await waitFor(async () =>
    expect(await getBooking("demo")).toMatchObject({ durationMinutes, answers })
  )
}

const SHORTENED =
  "Good news: your appointment now takes 30 minutes, 10:00–10:30."
const KEPT = "Your appointment stays at 60 minutes, 10:00–11:00."

test("starts at 60 minutes with nothing to say", async () => {
  await openPage()
  expect(summary()).toHaveTextContent("60 minutes")
  expect(notice()).toBe("")
})

test("a qualifying answer switches the booking to 30 minutes", async () => {
  await openPage()
  await choose("Quick hearing check")

  expect(notice()).toBe(SHORTENED)
  expect(summary()).toHaveTextContent("10:00–10:30")
  expect(summary()).toHaveTextContent("30 minutes")
  await expectSaved(30, { need: "quick" })
  await waitFor(() =>
    expect(tracked()).toEqual([
      "questions_viewed",
      "question_answered",
      "duration_switched_to_30",
    ])
  )
})

test("Keep 60 minutes undoes the switch and the same answer does not redo it", async () => {
  await openPage()
  await choose("Quick hearing check")
  await press("Keep 60 minutes")

  expect(notice()).toBe(KEPT)
  expect(summary()).toHaveTextContent("60 minutes")
  await expectSaved(60, { need: "quick" })
  await waitFor(() => expect(tracked()).toContain("switch_reverted_to_60"))

  await choose("Quick hearing check")
  expect(notice()).toBe(KEPT)
})

test("changing an answer after Keep 60 applies the rule again", async () => {
  await openPage()
  await choose("Quick hearing check")
  await press("Keep 60 minutes")
  await choose("Full hearing test")
  await choose("Quick hearing check")
  expect(notice()).toBe(SHORTENED)
  await expectSaved(30, { need: "quick" })
})

test("changing to an answer that does not qualify goes back to 60 and says so", async () => {
  await openPage()
  await choose("Quick hearing check")
  await choose("Full hearing test")

  expect(notice()).toBe("Your appointment is back to 60 minutes, 10:00–11:00.")
  expect(summary()).toHaveTextContent("60 minutes")
  await expectSaved(60, { need: "full" })
})

describe("a failed save", () => {
  test("rolls back the booking and the radios, and counts no switch", async () => {
    await openPage()
    failSaves()
    await choose("Quick hearing check")

    await waitFor(() =>
      expect(notice()).toBe(
        "Your last change was not saved. Your appointment is still 10:00–11:00."
      )
    )
    expect(summary()).toHaveTextContent("60 minutes")
    await waitFor(() =>
      expect(
        screen.getByRole("radio", { name: "Quick hearing check" })
      ).not.toBeChecked()
    )
    expect(await getBooking("demo")).toMatchObject({ durationMinutes: 60 })
    expect(tracked()).not.toContain("duration_switched_to_30")
  })

  test("can be tried again", async () => {
    await openPage()
    failSaves()
    await choose("Quick hearing check")
    await screen.findByRole("button", { name: "Try again" })

    setMockConfig({ failureRate: 0 })
    await press("Try again")

    expect(notice()).toBe(SHORTENED)
    expect(
      screen.getByRole("radio", { name: "Quick hearing check" })
    ).toBeChecked()
    await expectSaved(30, { need: "quick" })
    await waitFor(() => expect(tracked()).toContain("duration_switched_to_30"))
  })

  test("of Keep 60 leaves the booking at 30 with undo still offered", async () => {
    await openPage()
    await choose("Quick hearing check")
    await expectSaved(30, { need: "quick" })
    failSaves()
    await press("Keep 60 minutes")

    await screen.findByRole("button", { name: "Try again" })
    expect(summary()).toHaveTextContent("30 minutes")
    expect(notice()).toContain("still 10:00–10:30")

    setMockConfig({ failureRate: 0 })
    await press("Keep 60 minutes")
    await expectSaved(60, { need: "quick" })
  })

  test("that ends where it started can still be dismissed by trying again", async () => {
    await openPage()
    failSaves()
    await choose("Quick hearing check")
    await press("Clear answer")
    await press(
      (await screen.findByRole("button", { name: "Try again" })).textContent
    )
    setMockConfig({ failureRate: 0 })
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Try again" })).toBeVisible()
    )
    await press("Try again")
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull()
    )
  })
})

test("a reload keeps the choice, the undo and the analytics session", async () => {
  const { unmount } = await openPage()
  await choose("Quick hearing check")
  await waitFor(() => expect(tracked()).toContain("duration_switched_to_30"))
  act(unmount)

  await openPage()
  expect(notice()).toBe(SHORTENED)
  await press("Keep 60 minutes")
  await waitFor(() => expect(tracked()).toContain("switch_reverted_to_60"))

  const sessions = useAnalyticsStore.getState().events.map((e) => e.sessionId)
  expect(new Set(sessions).size).toBe(1)
})

test("clearing an answer is saved but is not counted as an answer", async () => {
  await openPage()
  await choose("Full hearing test")
  await press("Clear answer")
  await waitFor(async () =>
    expect((await getBooking("demo")).answers).toEqual({})
  )
  expect(tracked().filter((type) => type === "question_answered")).toHaveLength(
    1
  )
})
