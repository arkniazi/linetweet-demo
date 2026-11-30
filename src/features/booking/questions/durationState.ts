import { calculateDuration } from "@/features/booking/calculateDuration"
import type {
  Answers,
  BookingPatch,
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
  /** A failed change is sent again as a whole: the answers, and whether 60 was kept. */
  | { type: "reapplied"; patch: BookingPatch }
  | { type: "hydrated"; booking: BookingPatch }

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
): DurationState {
  switch (action.type) {
    case "answersChanged":
      return changeAnswers(state, compactAnswers(action.answers))
    case "keep60":
      return keep60(state)
    case "reapplied": {
      const changed = changeAnswers(state, compactAnswers(action.patch.answers))
      return action.patch.durationMinutes === 60 ? keep60(changed) : changed
    }
    case "hydrated":
      return hydrate(state, action.booking)
    default:
      return assertNever(action)
  }
}

function changeAnswers(state: DurationState, answers: Answers): DurationState {
  // Choosing the same answer again must not undo "Keep 60 minutes".
  if (sameAnswers(state.answers, answers)) return state

  const durationMinutes = calculateDuration(answers)
  const base = { answers, durationMinutes, keep60: false }

  if (durationMinutes === 30) return { ...base, notice: "shortened" }
  if (state.durationMinutes === 30) return { ...base, notice: "backTo60" }
  // Still 60: an older notice would describe a change that is no longer the latest one.
  return { ...base, notice: null }
}

function keep60(state: DurationState): DurationState {
  if (state.durationMinutes === 60) return state
  return { ...state, durationMinutes: 60, notice: "kept60", keep60: true }
}

/** Takes the saved booking as the truth, even where it disagrees with today's rule. */
function hydrate(state: DurationState, booking: BookingPatch): DurationState {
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
