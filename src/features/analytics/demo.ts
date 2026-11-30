import type {
  AnalyticsEvent,
  QuestionId,
  TrackedEvent,
} from "@/features/analytics/events"

export const DEMO_PERIOD_MS = 14 * 24 * 60 * 60 * 1000
/** Longer than any generated session, so none reaches past `now`. */
const MAX_SESSION_MS = 5 * 60 * 1000

/** mulberry32: small, seeded and good enough for demo data. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ALL: QuestionId[] = ["wearsHearingAids", "testedRecently", "need"]
/** Sets of answered questions that can lead to 30 minutes under the duration rule. */
const CAN_SHORTEN: QuestionId[][] = [
  ALL,
  ["need"],
  ["wearsHearingAids", "testedRecently"],
]
const STAYS_AT_60: QuestionId[][] = [
  ALL,
  ["wearsHearingAids"],
  ["testedRecently"],
]

/**
 * Invented sessions: about 60% answer, about 30% are shortened and 10 to 15% of
 * those are undone. The same arguments always give the same events.
 */
export function generateDemoEvents(
  count: number,
  seed: number,
  now: number
): AnalyticsEvent[] {
  const random = createRandom(seed)
  const pick = (sets: QuestionId[][]) =>
    sets[Math.floor(random() * sets.length)] ?? ALL

  const sessions = Array.from({ length: count }, (_, index) => {
    const sessionId = `demo-${seed}-${index}`
    const session: AnalyticsEvent[] = []
    let timestamp = Math.round(
      now - MAX_SESSION_MS - random() * (DEMO_PERIOD_MS - MAX_SESSION_MS)
    )
    const add = (event: TrackedEvent) => {
      session.push({ ...event, sessionId, timestamp, source: "demo" })
      timestamp += 2000 + Math.round(random() * 8000)
    }

    add({ type: "questions_viewed" })

    const answers = random() < 0.6
    const leavesFirst = random() < 0.06
    if (!answers || leavesFirst) add({ type: "questions_skipped" })
    if (!answers) return session

    const shortens = random() < 0.5
    for (const questionId of pick(shortens ? CAN_SHORTEN : STAYS_AT_60)) {
      add({ type: "question_answered", questionId })
    }
    if (!shortens) return session

    add({ type: "duration_switched_to_30" })
    if (random() >= 0.125) return session

    if (random() < 0.7) {
      add({ type: "switch_reverted_to_60", cause: "keep60" })
      return session
    }
    add({ type: "question_answered", questionId: "need" })
    add({ type: "switch_reverted_to_60", cause: "answerChanged" })
    if (random() < 0.3) {
      add({ type: "question_answered", questionId: "need" })
      add({ type: "duration_switched_to_30" })
    }
    return session
  })

  return sessions.flat().sort((a, b) => a.timestamp - b.timestamp)
}
