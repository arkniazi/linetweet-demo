import { describe, expect, test } from "vitest"

import { DEMO_PERIOD_MS, generateDemoEvents } from "@/features/analytics/demo"
import { analyticsEventSchema } from "@/features/analytics/events"
import {
  DEMO_SESSION_COUNT,
  MAX_EVENTS,
  seedDemoSessions,
  useAnalyticsStore,
} from "@/features/analytics/store"
import { computeKpis } from "@/features/kpi/computeKpis"

const NOW = Date.UTC(2026, 10, 30, 9)

describe("generateDemoEvents", () => {
  test("is deterministic, and another seed gives other sessions", () => {
    expect(generateDemoEvents(50, 1, NOW)).toEqual(
      generateDemoEvents(50, 1, NOW)
    )
    expect(
      generateDemoEvents(50, 1, NOW).map((event) => event.timestamp)
    ).not.toEqual(
      generateDemoEvents(50, 2, NOW).map((event) => event.timestamp)
    )
  })

  test("gives valid demo events within the last 14 days", () => {
    for (const event of generateDemoEvents(500, 3, NOW)) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(true)
      expect(event.source).toBe("demo")
      expect(event.timestamp).toBeLessThanOrEqual(NOW)
      expect(event.timestamp).toBeGreaterThanOrEqual(NOW - DEMO_PERIOD_MS)
    }
  })

  test("the rates hold over many sessions", () => {
    const kpis = computeKpis(generateDemoEvents(20_000, 5, NOW))
    expect(kpis.answerRate.value).toBeCloseTo(0.6, 1)
    expect(kpis.shortenedRate.value).toBeCloseTo(0.3, 1)
    expect(kpis.revertRate.value).toBeCloseTo(0.125, 1)
  })
})

test("the default seed shows 200 sessions with realistic rates", () => {
  seedDemoSessions(undefined, undefined, NOW)
  const { events } = useAnalyticsStore.getState()
  const { confirmations, answerRate, shortenedRate, revertRate } =
    computeKpis(events)

  expect(events.length).toBeLessThan(MAX_EVENTS)
  expect(confirmations).toBe(DEMO_SESSION_COUNT)
  expect(answerRate.value).toBeGreaterThan(0.55)
  expect(answerRate.value).toBeLessThan(0.65)
  expect(shortenedRate.value).toBeGreaterThan(0.27)
  expect(shortenedRate.value).toBeLessThan(0.33)
  expect(revertRate.value).toBeGreaterThanOrEqual(0.1)
  expect(revertRate.value).toBeLessThanOrEqual(0.15)
})
