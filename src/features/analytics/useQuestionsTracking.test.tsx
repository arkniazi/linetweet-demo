import { render } from "@testing-library/react"
import { StrictMode, useRef } from "react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import {
  resetAnalytics,
  startSession,
  track,
  useAnalyticsStore,
} from "@/features/analytics/store"
import { useQuestionsTracking } from "@/features/analytics/useQuestionsTracking"

const types = () =>
  useAnalyticsStore.getState().events.map((event) => event.type)

function Card() {
  const ref = useRef<HTMLElement>(null)
  useQuestionsTracking(ref)
  return <section ref={ref} />
}

const renderCard = () =>
  render(
    <StrictMode>
      <Card />
    </StrictMode>
  )

class FakeObserver {
  static active = new Set<FakeObserver>()
  private readonly callback: IntersectionObserverCallback
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
  }
  observe() {
    FakeObserver.active.add(this)
  }
  disconnect() {
    FakeObserver.active.delete(this)
  }
  static emit(isIntersecting: boolean) {
    for (const observer of FakeObserver.active) {
      const entry = { isIntersecting } as IntersectionObserverEntry
      observer.callback([entry], observer as unknown as IntersectionObserver)
    }
  }
}

beforeEach(() => {
  resetAnalytics()
  startSession()
  FakeObserver.active.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe("viewed", () => {
  test("is reported once, when the card comes into view", () => {
    vi.stubGlobal("IntersectionObserver", FakeObserver)
    const { unmount } = renderCard()
    expect(FakeObserver.active.size).toBe(1)

    FakeObserver.emit(false)
    expect(types()).toEqual([])

    FakeObserver.emit(true)
    FakeObserver.emit(true)
    expect(types()).toEqual(["questions_viewed"])
    unmount()
    expect(FakeObserver.active.size).toBe(0)
  })

  test("is reported on mount, once, without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined)
    renderCard()
    expect(types()).toEqual(["questions_viewed"])
  })
})

describe("skipped", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", undefined)
  })

  const hidePage = (state: DocumentVisibilityState) => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(state)
    document.dispatchEvent(new Event("visibilitychange"))
  }

  test("is reported once when the page is hidden and then left", () => {
    renderCard()
    hidePage("visible")
    expect(types()).toEqual(["questions_viewed"])

    hidePage("hidden")
    window.dispatchEvent(new Event("pagehide"))
    expect(types()).toEqual(["questions_viewed", "questions_skipped"])
  })

  test("is not reported after an answer", () => {
    renderCard()
    track({ type: "question_answered", questionId: "need" })
    window.dispatchEvent(new Event("pagehide"))
    expect(types()).not.toContain("questions_skipped")
  })

  test("is not reported after unmount", () => {
    renderCard().unmount()
    window.dispatchEvent(new Event("pagehide"))
    expect(types()).not.toContain("questions_skipped")
  })
})
