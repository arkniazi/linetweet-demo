import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  analyticsEventSchema,
  type AnalyticsEvent,
} from "@/features/analytics/events"
import { STORAGE_KEY, STORAGE_VERSION } from "@/features/analytics/storage"
import {
  MAX_EVENTS,
  resetAnalytics,
  seedDemoSessions,
  startSession,
  track,
  useAnalyticsStore,
} from "@/features/analytics/store"

const events = () => useAnalyticsStore.getState().events
const types = () => events().map((event) => event.type)

function viewedEvent(sessionId: string): AnalyticsEvent {
  return { type: "questions_viewed", sessionId, timestamp: 1, source: "live" }
}

function writeStorage(stored: unknown[], version = STORAGE_VERSION) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ state: { events: stored }, version })
  )
}

beforeEach(() => {
  resetAnalytics()
  startSession()
})

describe("event schema", () => {
  test("rejects an event that carries the answer value", () => {
    const event = {
      type: "question_answered",
      questionId: "need",
      sessionId: "a",
      timestamp: 1,
      source: "live",
    }
    expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    expect(
      analyticsEventSchema.safeParse({ ...event, value: "quick" }).success
    ).toBe(false)
  })

  test.each([
    ["unknown type", { type: "page_viewed" }],
    ["unknown question", { type: "question_answered", questionId: "age" }],
    ["unknown cause", { type: "switch_reverted_to_60", cause: "other" }],
  ])("rejects %s", (_name, event) => {
    const meta = { sessionId: "a", timestamp: 1, source: "live" }
    expect(analyticsEventSchema.safeParse({ ...event, ...meta }).success).toBe(
      false
    )
  })
})

describe("track", () => {
  test("adds session, time and source, and stores the event", () => {
    const sessionId = startSession()
    track({ type: "questions_viewed" })

    expect(events()).toEqual([
      expect.objectContaining({
        type: "questions_viewed",
        sessionId,
        source: "live",
      }),
    ])
    expect(localStorage.getItem(STORAGE_KEY)).toContain(sessionId)
  })

  test("records viewed once per session", () => {
    track({ type: "questions_viewed" })
    track({ type: "questions_viewed" })
    expect(types()).toEqual(["questions_viewed"])

    startSession()
    track({ type: "questions_viewed" })
    expect(types()).toHaveLength(2)
  })

  test("records skipped once, only after a view", () => {
    track({ type: "questions_skipped" })
    expect(types()).toEqual([])

    track({ type: "questions_viewed" })
    track({ type: "questions_skipped" })
    track({ type: "questions_skipped" })
    expect(types()).toEqual(["questions_viewed", "questions_skipped"])
  })

  test("never records skipped after an answer", () => {
    track({ type: "questions_viewed" })
    track({ type: "question_answered", questionId: "need" })
    track({ type: "questions_skipped" })
    expect(types()).not.toContain("questions_skipped")
  })

  test("an answer implies that the questions were seen", () => {
    track({ type: "question_answered", questionId: "need" })
    expect(types()).toEqual(["questions_viewed", "question_answered"])
  })

  test("drops the oldest events beyond the cap", () => {
    writeStorage(
      Array.from({ length: MAX_EVENTS }, (_, index) => viewedEvent(`s${index}`))
    )
    track({ type: "questions_viewed" })

    expect(events()).toHaveLength(MAX_EVENTS)
    expect(events()[0]?.sessionId).toBe("s1")
    expect(events().at(-1)?.source).toBe("live")
  })

  test("keeps events another tab wrote in the meantime", () => {
    writeStorage([viewedEvent("other-tab")])
    track({ type: "questions_viewed" })
    expect(events()).toHaveLength(2)
  })
})

describe("storage", () => {
  test.each([
    ["broken JSON", "{"],
    ["another shape", JSON.stringify({ events: "no" })],
    ["another version", JSON.stringify({ state: { events: [] }, version: 99 })],
  ])("%s counts as empty", async (_name, raw) => {
    track({ type: "questions_viewed" })
    localStorage.setItem(STORAGE_KEY, raw)
    await useAnalyticsStore.persist.rehydrate()
    expect(events()).toEqual([])

    track({ type: "questions_viewed" })
    expect(types()).toEqual(["questions_viewed"])
  })

  test("keeps valid events next to invalid ones", async () => {
    writeStorage([{ type: "nonsense" }, viewedEvent("good"), null])
    await useAnalyticsStore.persist.rehydrate()
    expect(events()).toEqual([viewedEvent("good")])
  })

  test("counts in memory when storage is unavailable", () => {
    const unavailable = () => {
      throw new DOMException("denied", "SecurityError")
    }
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(unavailable)
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(unavailable)

    track({ type: "questions_viewed" })
    track({ type: "question_answered", questionId: "need" })
    expect(types()).toEqual(["questions_viewed", "question_answered"])
  })

  test("follows changes made in another tab", () => {
    writeStorage([viewedEvent("other-tab")])
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }))
    expect(events()).toEqual([viewedEvent("other-tab")])

    localStorage.clear()
    window.dispatchEvent(new StorageEvent("storage", { key: null }))
    expect(events()).toEqual([])
  })

  test("ignores other keys", () => {
    writeStorage([viewedEvent("other-tab")])
    window.dispatchEvent(new StorageEvent("storage", { key: "booking" }))
    expect(events()).toEqual([])
  })
})

describe("demo sessions", () => {
  test("seeding twice replaces demo sessions and keeps live events", () => {
    track({ type: "questions_viewed" })
    seedDemoSessions(20, 1, 1_800_000_000_000)
    const first = events()
    seedDemoSessions(20, 1, 1_800_000_000_000)

    expect(events()).toEqual(first)
    expect(events().filter((event) => event.source === "live")).toHaveLength(1)
  })

  test("another seed leaves none of the earlier sessions", () => {
    seedDemoSessions(20, 1)
    seedDemoSessions(5, 2)
    expect(new Set(events().map((event) => event.sessionId)).size).toBe(5)
  })

  test("reset deletes everything", () => {
    track({ type: "questions_viewed" })
    seedDemoSessions(5)
    resetAnalytics()
    expect(events()).toEqual([])
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain("demo-")
  })
})
