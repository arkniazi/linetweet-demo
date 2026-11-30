import { describe, expect, test } from "vitest"

import type { AnalyticsEvent, TrackedEvent } from "@/features/analytics/events"
import { computeKpis } from "@/features/kpi/computeKpis"

const viewed: TrackedEvent = { type: "questions_viewed" }
const answered: TrackedEvent = { type: "question_answered", questionId: "need" }
const skipped: TrackedEvent = { type: "questions_skipped" }
const to30: TrackedEvent = { type: "duration_switched_to_30" }
const keep60: TrackedEvent = { type: "switch_reverted_to_60", cause: "keep60" }
const changed: TrackedEvent = {
  type: "switch_reverted_to_60",
  cause: "answerChanged",
}

let sessions = 0
function session(
  events: TrackedEvent[],
  source: AnalyticsEvent["source"] = "live"
): AnalyticsEvent[] {
  sessions += 1
  const sessionId = `session-${sessions}`
  return events.map((event, index) => ({
    ...event,
    sessionId,
    timestamp: sessions * 1000 + index,
    source,
  }))
}

const kpisOf = (...all: TrackedEvent[][]) =>
  computeKpis(all.flatMap((events) => session(events)))

describe("without data", () => {
  test("rates are null, never NaN, and nothing is freed", () => {
    expect(computeKpis([])).toEqual({
      confirmations: 0,
      answered: 0,
      skipped: 0,
      everShortened: 0,
      finallyShortened: 0,
      answerRate: { numerator: 0, denominator: 0, value: null },
      shortenedRate: { numerator: 0, denominator: 0, value: null },
      revertRate: { numerator: 0, denominator: 0, value: null },
      revertCauses: { keep60: 0, answerChanged: 0 },
      staffMinutesFreed: 0,
      bySource: { live: 0, demo: 0 },
      period: null,
    })
  })

  test("revert rate stays null while nothing was shortened", () => {
    const kpis = kpisOf([viewed, answered])
    expect(kpis.shortenedRate.value).toBe(0)
    expect(kpis.revertRate.value).toBeNull()
  })
})

describe("answer rate", () => {
  test("counts sessions, not answers or repeated views", () => {
    const kpis = kpisOf([viewed, viewed, answered, answered], [viewed, skipped])
    expect(kpis.answerRate).toEqual({
      numerator: 1,
      denominator: 2,
      value: 0.5,
    })
  })

  test("a session that skipped and came back counts as answered only", () => {
    const kpis = kpisOf([viewed, skipped, answered])
    expect(kpis.answered).toBe(1)
    expect(kpis.skipped).toBe(0)
  })

  test("skipped needs no answer and leaves out visitors still on the page", () => {
    expect(kpisOf([viewed, skipped], [viewed]).skipped).toBe(1)
  })

  test("sessions without a view are outside every number", () => {
    const kpis = kpisOf([answered, to30, keep60], [viewed])
    expect(kpis.answerRate).toMatchObject({ numerator: 0, denominator: 1 })
    expect(kpis.everShortened).toBe(0)
    expect(kpis.revertRate.value).toBeNull()
  })
})

describe("shortened rate, revert rate and minutes", () => {
  test("a kept switch frees 30 minutes", () => {
    const kpis = kpisOf([viewed, answered, to30], [viewed])
    expect(kpis.shortenedRate.value).toBe(0.5)
    expect(kpis.revertRate.value).toBe(0)
    expect(kpis.staffMinutesFreed).toBe(30)
  })

  test("a reverted switch stays in the shortened rate but frees nothing", () => {
    const kpis = kpisOf([viewed, answered, to30, keep60])
    expect(kpis.shortenedRate.value).toBe(1)
    expect(kpis.revertRate.value).toBe(1)
    expect(kpis.finallyShortened).toBe(0)
    expect(kpis.staffMinutesFreed).toBe(0)
  })

  test("reverted and switched again ends as shortened, and was still reverted", () => {
    const kpis = kpisOf([viewed, answered, to30, changed, answered, to30])
    expect(kpis.everShortened).toBe(1)
    expect(kpis.revertRate.value).toBe(1)
    expect(kpis.staffMinutesFreed).toBe(30)
  })

  test("several switches and reverts count the session once", () => {
    const kpis = kpisOf([viewed, to30, to30, changed, to30, keep60])
    expect(kpis.shortenedRate).toMatchObject({ numerator: 1, denominator: 1 })
    expect(kpis.revertRate).toMatchObject({ numerator: 1, denominator: 1 })
    expect(kpis.revertCauses).toEqual({ keep60: 1, answerChanged: 0 })
    expect(kpis.staffMinutesFreed).toBe(0)
  })

  test("a revert without an earlier switch undoes nothing", () => {
    const kpis = kpisOf([viewed, keep60, to30])
    expect(kpis.revertRate).toMatchObject({ numerator: 0, denominator: 1 })
    expect(kpis.staffMinutesFreed).toBe(30)
  })

  test("revert causes add up to the reverted sessions", () => {
    const kpis = kpisOf(
      [viewed, to30, keep60],
      [viewed, to30, changed],
      [viewed, to30, keep60],
      [viewed, to30]
    )
    expect(kpis.revertRate).toEqual({
      numerator: 3,
      denominator: 4,
      value: 0.75,
    })
    expect(kpis.revertCauses).toEqual({ keep60: 2, answerChanged: 1 })
  })
})

describe("input", () => {
  test("order across sessions and array order do not matter", () => {
    const events = [
      ...session([viewed, answered, to30, keep60]),
      ...session([viewed, answered, to30]),
    ]
    expect(computeKpis(events.toReversed())).toEqual(computeKpis(events))
  })

  test("equal timestamps keep the recorded order", () => {
    const events = session([viewed, to30, keep60]).map((event) => ({
      ...event,
      timestamp: 5,
    }))
    expect(computeKpis(events).staffMinutesFreed).toBe(0)
  })

  test("is not changed", () => {
    const events = Object.freeze(session([viewed, answered]))
    expect(() => computeKpis(events)).not.toThrow()
  })

  test("reports sources and the period", () => {
    const first = session([viewed])
    const last = session([viewed, answered], "demo")
    const kpis = computeKpis([...last, ...first])
    expect(kpis.bySource).toEqual({ live: 1, demo: 1 })
    expect(kpis.period).toEqual({
      from: first[0]?.timestamp,
      to: last[0]?.timestamp,
    })
  })
})
