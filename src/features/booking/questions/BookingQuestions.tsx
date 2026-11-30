import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useReducer, useRef } from "react"

import { track } from "@/features/analytics/store"
import { useQuestionsTracking } from "@/features/analytics/useQuestionsTracking"
import {
  initialDurationState,
  nextDurationState,
  type DurationAction,
} from "@/features/booking/questions/durationState"
import { QuestionsCard } from "@/features/booking/questions/QuestionsCard"
import type { Booking, BookingPatch } from "@/features/booking/schemas"
import {
  updateBookingKey,
  useUpdateBooking,
} from "@/features/booking/useBooking"
import { useLocale } from "@/features/locale/useT"
import { formatTimeRange } from "@/lib/formatBooking"

/** Connects the questions card to the duration rules, the API and analytics. */
export function BookingQuestions({ booking }: { booking: Booking }) {
  const queryClient = useQueryClient()
  const locale = useLocale()
  const update = useUpdateBooking(booking.id)
  const [state, dispatch] = useReducer(nextDurationState, booking, (saved) =>
    nextDurationState(initialDurationState, {
      type: "hydrated",
      booking: saved,
    })
  )

  // While an update is pending the customer's input leads. After the last one the booking does,
  // which is how a failed save rolls back.
  const isSaving = update.isPending
  useEffect(() => {
    const mutationKey = updateBookingKey(booking.id)
    if (queryClient.isMutating({ mutationKey }) > 0) return
    dispatch({ type: "hydrated", booking })
  }, [booking, isSaving, queryClient])

  const savedDuration = useRef(booking.durationMinutes)

  /** Counts a switch only once the server has it, so a failed save never reaches the KPIs. */
  function trackSaved({ durationMinutes }: BookingPatch, kept60: boolean) {
    if (savedDuration.current === durationMinutes) return
    savedDuration.current = durationMinutes
    track(
      durationMinutes === 30
        ? { type: "duration_switched_to_30" }
        : {
            type: "switch_reverted_to_60",
            cause: kept60 ? "keep60" : "answerChanged",
          }
    )
  }

  function change(action: DurationAction) {
    const next = nextDurationState(state, action)
    // A retry is always sent: the failed patch may equal the booking it was rolled back to.
    if (next === state && action.type !== "reapplied") return
    dispatch(action)

    const { answers, durationMinutes, keep60 } = next
    const patch = { answers, durationMinutes }
    update.mutateAsync(patch).then(
      () => trackSaved(patch, keep60),
      () => undefined // shown through update.isError
    )
  }

  const cardRef = useRef<HTMLDivElement>(null)
  useQuestionsTracking(cardRef)

  return (
    <div ref={cardRef}>
      <QuestionsCard
        locale={locale}
        answers={state.answers}
        notice={state.notice}
        timeRange={formatTimeRange(booking.startsAt, state.durationMinutes)}
        saveState={isSaving ? "saving" : update.isError ? "error" : "idle"}
        onAnswerChange={(answers, questionId) => {
          if (answers[questionId])
            track({ type: "question_answered", questionId })
          change({ type: "answersChanged", answers })
        }}
        onKeep60={() => change({ type: "keep60" })}
        onRetry={() => {
          if (update.variables)
            change({ type: "reapplied", patch: update.variables })
        }}
      />
    </div>
  )
}
