import { create } from "zustand"
import { persist } from "zustand/middleware"

import { generateDemoEvents } from "@/features/analytics/demo"
import {
  analyticsEventSchema,
  type AnalyticsEvent,
  type TrackedEvent,
} from "@/features/analytics/events"
import {
  analyticsStorage,
  readEvents,
  STORAGE_KEY,
  STORAGE_VERSION,
  type AnalyticsState,
} from "@/features/analytics/storage"

/**
 * Oldest events go first. A session cut by the cap loses `questions_viewed` first,
 * which takes it out of every metric instead of leaving it half counted.
 */
export const MAX_EVENTS = 2000

export const DEMO_SESSION_COUNT = 200
/** Chosen so that 200 sessions land close to the rates in demo.ts. */
const DEMO_SEED = 11

export const useAnalyticsStore = create<AnalyticsState>()(
  persist((): AnalyticsState => ({ events: [] }), {
    name: STORAGE_KEY,
    version: STORAGE_VERSION,
    storage: analyticsStorage,
  })
)

function save(events: AnalyticsEvent[]) {
  useAnalyticsStore.setState({ events: events.slice(-MAX_EVENTS) })
}

// The storage event fires only in the other tabs. `key` is null after localStorage.clear().
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    void useAnalyticsStore.persist.rehydrate()
  }
})

const SESSION_KEY = "hearing-test-demo:session"

/** Fallback for a blocked sessionStorage: the session then ends with the page load. */
let memorySessionId: string | undefined

function readSessionId(): string | undefined {
  try {
    return sessionStorage.getItem(SESSION_KEY) ?? memorySessionId
  } catch {
    return memorySessionId
  }
}

/**
 * Starts a new confirmation session and returns its id. A tab gets one by itself on the
 * first event and keeps it across reloads, so a reload is not counted as another
 * confirmation and a later "Keep 60 minutes" undoes the right switch.
 * Do not call it in an effect: StrictMode would start two.
 */
export function startSession(): string {
  // Not crypto.randomUUID, which is missing on plain http, such as a phone on the local network.
  const random = crypto.getRandomValues(new Uint32Array(4))
  const sessionId = Array.from(random, (part) => part.toString(36)).join("-")
  memorySessionId = sessionId
  try {
    sessionStorage.setItem(SESSION_KEY, sessionId)
  } catch {
    // memorySessionId is enough for this page load.
  }
  return sessionId
}

/**
 * Records one event for the current session. Works outside React and never throws.
 * The once-per-session rules live here rather than in the hook, so repeated effects are harmless.
 */
export function track(tracked: TrackedEvent): void {
  const sessionId = readSessionId() ?? startSession()
  // Read storage, not memory: another tab may have written since the last storage event.
  const events = readEvents()
  const has = (type: AnalyticsEvent["type"]) =>
    events.some((event) => event.sessionId === sessionId && event.type === type)

  if (tracked.type === "questions_viewed" && has("questions_viewed")) return
  if (
    tracked.type === "questions_skipped" &&
    (!has("questions_viewed") ||
      has("question_answered") ||
      has("questions_skipped"))
  ) {
    return
  }

  const meta = { sessionId, timestamp: Date.now(), source: "live" as const }
  const parsed = analyticsEventSchema.safeParse({ ...tracked, ...meta })
  if (!parsed.success) return

  // Answering implies seeing, even if the observer has not fired yet.
  const impliedView: AnalyticsEvent[] =
    tracked.type === "question_answered" && !has("questions_viewed")
      ? [{ ...meta, type: "questions_viewed" }]
      : []
  save([...events, ...impliedView, parsed.data])
}

/** Adds demo sessions, replacing earlier ones. Live events are kept. */
export function seedDemoSessions(
  count = DEMO_SESSION_COUNT,
  seed = DEMO_SEED,
  now = Date.now()
): void {
  const live = readEvents().filter((event) => event.source === "live")
  // Demo events come first, so the cap drops them before any live event.
  save([...generateDemoEvents(count, seed, now), ...live])
}

/** Deletes every event, live and demo. */
export function resetAnalytics(): void {
  save([])
}
