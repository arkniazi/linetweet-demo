import type { AnalyticsEvent } from "@/features/analytics/events"

export const MINUTES_FREED_PER_BOOKING = 60 - 30

export interface Rate {
  numerator: number
  denominator: number
  /** 0 to 1, or null when there is nothing to divide by. */
  value: number | null
}

export interface Kpis {
  /** Sessions in which the questions were seen. Every other number is a part of these. */
  confirmations: number
  answered: number
  /** Left without ever answering. Coming back to answer takes a session out of this count. */
  skipped: number
  everShortened: number
  finallyShortened: number
  answerRate: Rate
  shortenedRate: Rate
  revertRate: Rate
  /** Reverted sessions by the cause of their last revert. */
  revertCauses: Record<RevertCause, number>
  staffMinutesFreed: number
  bySource: Record<AnalyticsEvent["source"], number>
  /** Timestamps of the first and last confirmation. */
  period: { from: number; to: number } | null
}

type RevertCause = Extract<
  AnalyticsEvent,
  { type: "switch_reverted_to_60" }
>["cause"]

/**
 * One session stands for one booking.
 *
 * "Shortened" has two readings, so they are two numbers:
 * - everShortened: switched to 30 at least once, and still counted when undone.
 *   It feeds the shortened rate, so the revert rate reads against it.
 * - finallyShortened: at 30 after the last switch or revert. Only these free staff
 *   time, because a booking put back to 60 frees none.
 */
export function computeKpis(events: readonly AnalyticsEvent[]): Kpis {
  const sessions = groupBySession(events)
  let answered = 0
  let skipped = 0
  let everShortened = 0
  let finallyShortened = 0
  let reverted = 0
  const revertCauses = { keep60: 0, answerChanged: 0 }
  const bySource = { live: 0, demo: 0 }
  const viewedAt: number[] = []

  for (const session of sessions) {
    const viewed = session.find((event) => event.type === "questions_viewed")
    // Outside the denominator, so outside every numerator: no rate can pass 100%.
    if (!viewed) continue
    viewedAt.push(viewed.timestamp)
    bySource[viewed.source] += 1

    const outcome = summarize(session)
    if (outcome.hasAnswer) answered += 1
    else if (outcome.hasSkip) skipped += 1
    if (outcome.hasSwitch) everShortened += 1
    if (outcome.endsAt30) finallyShortened += 1
    if (outcome.lastRevert) {
      reverted += 1
      revertCauses[outcome.lastRevert] += 1
    }
  }

  const confirmations = viewedAt.length
  return {
    confirmations,
    answered,
    skipped,
    everShortened,
    finallyShortened,
    answerRate: rate(answered, confirmations),
    shortenedRate: rate(everShortened, confirmations),
    revertRate: rate(reverted, everShortened),
    revertCauses,
    staffMinutesFreed: finallyShortened * MINUTES_FREED_PER_BOOKING,
    bySource,
    period:
      confirmations === 0
        ? null
        : { from: Math.min(...viewedAt), to: Math.max(...viewedAt) },
  }
}

function rate(numerator: number, denominator: number): Rate {
  return {
    numerator,
    denominator,
    value: denominator === 0 ? null : numerator / denominator,
  }
}

function groupBySession(events: readonly AnalyticsEvent[]): AnalyticsEvent[][] {
  const sessions = new Map<string, AnalyticsEvent[]>()
  // The sort is stable: events with the same timestamp keep the order they were recorded in.
  for (const event of events.toSorted((a, b) => a.timestamp - b.timestamp)) {
    const session = sessions.get(event.sessionId)
    if (session) session.push(event)
    else sessions.set(event.sessionId, [event])
  }
  return [...sessions.values()]
}

function summarize(session: readonly AnalyticsEvent[]) {
  let hasSwitch = false
  let endsAt30 = false
  let lastRevert: RevertCause | null = null
  for (const event of session) {
    if (event.type === "duration_switched_to_30") {
      hasSwitch = true
      endsAt30 = true
    } else if (event.type === "switch_reverted_to_60") {
      endsAt30 = false
      // Without an earlier switch in this session there is nothing to undo.
      if (hasSwitch) lastRevert = event.cause
    }
  }
  return {
    hasAnswer: session.some((event) => event.type === "question_answered"),
    hasSkip: session.some((event) => event.type === "questions_skipped"),
    hasSwitch,
    endsAt30,
    lastRevert,
  }
}
