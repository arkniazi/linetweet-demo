import { useEffect, type RefObject } from "react"

import { track } from "@/features/analytics/store"

/**
 * Reports when the questions are seen, and when the page is left without an answer.
 * Call it in the component that renders the questions card, so the ref is set on mount.
 * `track` drops repeats, so StrictMode and repeated page hides are harmless.
 */
export function useQuestionsTracking(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = ref.current
    if (!element) return

    const reportViewed = () => track({ type: "questions_viewed" })
    if (typeof IntersectionObserver === "undefined") {
      reportViewed()
      return
    }

    // Seen once the card reaches past the bottom fifth of the screen. A share of the card's
    // own height would never be met when the customer zooms in and it outgrows the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        reportViewed()
        observer.disconnect()
      },
      { rootMargin: "0px 0px -20% 0px" }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  useEffect(() => {
    const reportSkipped = () => track({ type: "questions_skipped" })
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") reportSkipped()
    }
    // Closing a tab on a phone may fire only visibilitychange, so both are needed.
    window.addEventListener("pagehide", reportSkipped)
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      window.removeEventListener("pagehide", reportSkipped)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [])
}
