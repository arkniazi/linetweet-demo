import { calculateDuration } from "@/features/booking/calculateDuration"
import type {
  Answers,
  Booking,
  DurationMinutes,
} from "@/features/booking/schemas"

/** What the customer is told about the duration. `null` means there is nothing to say. */
export type DurationNoticeKind = "shortened" | "kept60" | "backTo60"

export type DurationState = {
  answers: Answers
  durationMinutes: DurationMinutes
  notice: DurationNoticeKind | null
  /** The customer chose 60 minutes although the current answers qualify for 30. */
  keep60: boolean
}

export type DurationAction =
  | { type: "answersChanged"; answers: Answers }
  | { type: "keep60" }
  | { type: "hydrated"; booking: Pick<Booking, "answers" | "durationMinutes"> }

/** Optimistic: report these only once the save has succeeded. */
export type DurationEvent =
  | { type: "switchedTo30" }
  | { type: "revertedTo60"; cause: "keep60" | "answerChanged" }

export type DurationTransition = {
  state: DurationState
  events: readonly DurationEvent[]
}

export const initialDurationState: DurationState = {
  answers: {},
  durationMinutes: 60,
  notice: null,
  keep60: false,
}

/** Drops unanswered questions, so `{ need: null }`, `{ need: undefined }` and `{}` are one value. */
export function compactAnswers({
  wearsHearingAids,
  testedRecently,
  need,
}: { [Id in keyof Answers]: Answers[Id] | null }): Answers {
  return {
    ...(wearsHearingAids && { wearsHearingAids }),
    ...(testedRecently && { testedRecently }),
    ...(need && { need }),
  }
}

/** Every duration change goes through here, so the rules live in one place and need no UI to test. */
export function nextDurationState(
  state: DurationState,
  action: DurationAction
): DurationTransition {
  switch (action.type) {
    case "answersChanged":
      return changeAnswers(state, compactAnswers(action.answers))
    case "keep60":
      return keep60(state)
    case "hydrated":
      return withoutEvents(hydrate(state, action.booking))
    default:
      return assertNever(action)
  }
}

function changeAnswers(
  state: DurationState,
  answers: Answers
): DurationTransition {
  // Choosing the same answer again must not undo "Keep 60 minutes".
  if (sameAnswers(state.answers, answers)) return withoutEvents(state)

  const durationMinutes = calculateDuration(answers)
  const base = { answers, durationMinutes, keep60: false }

  if (durationMinutes === 30) {
    return {
      state: { ...base, notice: "shortened" },
      events: state.durationMinutes === 30 ? [] : [{ type: "switchedTo30" }],
    }
  }
  if (state.durationMinutes === 30) {
    return {
      state: { ...base, notice: "backTo60" },
      events: [{ type: "revertedTo60", cause: "answerChanged" }],
    }
  }
  // Still 60: an older notice would describe a change that is no longer the latest one.
  return withoutEvents({ ...base, notice: null })
}

function keep60(state: DurationState): DurationTransition {
  if (state.durationMinutes === 60) return withoutEvents(state)
  return {
    state: { ...state, durationMinutes: 60, notice: "kept60", keep60: true },
    events: [{ type: "revertedTo60", cause: "keep60" }],
  }
}

/** Takes the saved booking as the truth, even where it disagrees with today's rule. */
function hydrate(
  state: DurationState,
  booking: Pick<Booking, "answers" | "durationMinutes">
): DurationState {
  const answers = compactAnswers(booking.answers)
  const { durationMinutes } = booking

  // A background refetch must not clear the notice on screen.
  if (
    state.durationMinutes === durationMinutes &&
    sameAnswers(state.answers, answers)
  ) {
    return state
  }
  if (durationMinutes === 30) {
    // Shown again after a reload, so "Keep 60 minutes" stays in reach.
    return { answers, durationMinutes, notice: "shortened", keep60: false }
  }
  // Qualifying answers saved at 60 can only mean that the customer kept 60.
  const kept = calculateDuration(answers) === 30
  return {
    answers,
    durationMinutes,
    notice: kept ? "kept60" : null,
    keep60: kept,
  }
}

function withoutEvents(state: DurationState): DurationTransition {
  return { state, events: [] }
}

function sameAnswers(a: Answers, b: Answers): boolean {
  return (
    a.wearsHearingAids === b.wearsHearingAids &&
    a.testedRecently === b.testedRecently &&
    a.need === b.need
  )
}

function assertNever(action: never): never {
  throw new Error(`Unknown duration action: ${JSON.stringify(action)}`)
}
