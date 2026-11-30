import { describe, expect, test } from "vitest"

import { calculateDuration } from "@/features/booking/calculateDuration"
import {
  compactAnswers,
  initialDurationState,
  nextDurationState,
  type DurationState,
} from "@/features/booking/questions/durationState"
import type { Answers, DurationMinutes } from "@/features/booking/schemas"

const QUICK: Answers = { need: "quick" }
const WEARER: Answers = { wearsHearingAids: "yes", testedRecently: "yes" }
const FULL: Answers = { need: "full" }

const ALL_ANSWERS: Answers[] = ([undefined, "yes", "no"] as const).flatMap(
  (wearsHearingAids) =>
    ([undefined, "yes", "no", "notSure"] as const).flatMap((testedRecently) =>
      ([undefined, "full", "quick", "notSure"] as const).map((need) =>
        compactAnswers({ wearsHearingAids, testedRecently, need })
      )
    )
)

const answer = (state: DurationState, answers: Answers) =>
  nextDurationState(state, { type: "answersChanged", answers })
const keep = (state: DurationState) =>
  nextDurationState(state, { type: "keep60" })
const hydrate = (answers: Answers, durationMinutes: DurationMinutes) =>
  nextDurationState(initialDurationState, {
    type: "hydrated",
    booking: { answers, durationMinutes },
  })

const shortened = answer(initialDurationState, QUICK).state
const kept = keep(shortened).state
const backTo60 = answer(shortened, FULL).state

describe("changing answers", () => {
  test.each([
    ["quick check", QUICK],
    ["recently tested wearer", WEARER],
  ])("%s switches to 30 at once", (_name, answers) => {
    expect(answer(initialDurationState, answers)).toEqual({
      state: {
        answers,
        durationMinutes: 30,
        notice: "shortened",
        keep60: false,
      },
      events: [{ type: "switchedTo30" }],
    })
  })

  test("a non-qualifying answer stays at 60 and says nothing", () => {
    expect(answer(initialDurationState, FULL)).toEqual({
      state: {
        answers: FULL,
        durationMinutes: 60,
        notice: null,
        keep60: false,
      },
      events: [],
    })
  })

  test("moving between qualifying answers stays at 30 without a new event", () => {
    const { state, events } = answer(shortened, WEARER)
    expect(state).toMatchObject({ durationMinutes: 30, notice: "shortened" })
    expect(events).toEqual([])
  })

  test.each<[string, Answers, Answers]>([
    ["changed", QUICK, FULL],
    ["cleared", QUICK, {}],
    ["cleared with an undefined key", QUICK, { need: undefined }],
    ["overruled by asking for the full test", WEARER, { ...WEARER, ...FULL }],
  ])("a qualifying answer that is %s goes back to 60", (_name, from, to) => {
    const before = answer(initialDurationState, from).state
    expect(answer(before, to)).toEqual({
      state: {
        answers: compactAnswers(to),
        durationMinutes: 60,
        notice: "backTo60",
        keep60: false,
      },
      events: [{ type: "revertedTo60", cause: "answerChanged" }],
    })
  })

  test("the backTo60 notice goes away with the next change that stays at 60", () => {
    const { state, events } = answer(backTo60, { need: "notSure" })
    expect(state).toMatchObject({ durationMinutes: 60, notice: null })
    expect(events).toEqual([])
  })

  test("qualifying again after backTo60 switches to 30 again", () => {
    const { state, events } = answer(backTo60, QUICK)
    expect(state).toEqual(shortened)
    expect(events).toEqual([{ type: "switchedTo30" }])
  })

  test.each([
    ["initial", initialDurationState],
    ["shortened", shortened],
    ["kept60", kept],
    ["backTo60", backTo60],
  ])("the same answers again change nothing when %s", (_name, state) => {
    const same = { wearsHearingAids: undefined, ...state.answers }
    const result = answer(state, same)
    expect(result.state).toBe(state)
    expect(result.events).toEqual([])
  })
})

describe("keep 60", () => {
  test("goes back to 60 and remembers the choice", () => {
    expect(keep(shortened)).toEqual({
      state: {
        answers: QUICK,
        durationMinutes: 60,
        notice: "kept60",
        keep60: true,
      },
      events: [{ type: "revertedTo60", cause: "keep60" }],
    })
  })

  test.each([
    ["initial", initialDurationState],
    ["kept60", kept],
    ["backTo60", backTo60],
  ])("does nothing when already at 60 (%s)", (_name, state) => {
    const result = keep(state)
    expect(result.state).toBe(state)
    expect(result.events).toEqual([])
  })

  test("a real change to other qualifying answers is evaluated again", () => {
    const { state, events } = answer(kept, WEARER)
    expect(state).toMatchObject({
      durationMinutes: 30,
      notice: "shortened",
      keep60: false,
    })
    expect(events).toEqual([{ type: "switchedTo30" }])
  })

  test("a change to non-qualifying answers forgets the choice and is not a revert", () => {
    const { state, events } = answer(kept, FULL)
    expect(state).toMatchObject({
      durationMinutes: 60,
      notice: null,
      keep60: false,
    })
    expect(events).toEqual([])
  })
})

describe("hydrating from a saved booking", () => {
  test.each<[string, Answers, DurationMinutes, Partial<DurationState>]>([
    ["no answers", {}, 60, { notice: null, keep60: false }],
    ["non-qualifying answers", FULL, 60, { notice: null, keep60: false }],
    ["30 keeps undo in reach", QUICK, 30, { notice: "shortened" }],
    [
      "qualifying at 60 was kept by the customer",
      QUICK,
      60,
      { notice: "kept60", keep60: true },
    ],
    // Possible when the rule changes after a booking was saved.
    ["30 that no longer qualifies", FULL, 30, { notice: "shortened" }],
  ])("%s", (_name, answers, durationMinutes, expected) => {
    const { state, events } = hydrate(answers, durationMinutes)
    expect(state).toMatchObject({ answers, durationMinutes, ...expected })
    expect(events).toEqual([])
  })

  test("a kept 60 survives a reload and the same answer again", () => {
    const reloaded = hydrate(kept.answers, kept.durationMinutes).state
    expect(reloaded).toEqual(kept)
    expect(answer(reloaded, QUICK).state).toBe(reloaded)
  })

  test("undo works after a reload at 30", () => {
    expect(keep(hydrate(QUICK, 30).state).state).toEqual(kept)
  })

  test("refetching the same booking keeps the notice on screen", () => {
    const { state } = nextDurationState(backTo60, {
      type: "hydrated",
      booking: { answers: FULL, durationMinutes: 60 },
    })
    expect(state).toBe(backTo60)
  })

  test("a booking that differs replaces the optimistic state", () => {
    const { state } = nextDurationState(shortened, {
      type: "hydrated",
      booking: { answers: {}, durationMinutes: 60 },
    })
    expect(state).toEqual(initialDurationState)
  })
})

describe("every pair of answers", () => {
  test.each(["as calculated", "after keep 60"])("%s", (start) => {
    for (const from of ALL_ANSWERS) {
      const calculated = hydrate(from, calculateDuration(from)).state
      const before =
        start === "after keep 60" ? keep(calculated).state : calculated

      for (const to of ALL_ANSWERS) {
        const { state, events } = answer(before, to)
        if (from === to) {
          expect(state).toBe(before)
          expect(events).toEqual([])
          continue
        }
        expect(state.keep60).toBe(false)
        expect(state.durationMinutes).toBe(calculateDuration(to))
        expect(state.notice === "shortened").toBe(state.durationMinutes === 30)
        expect(state.notice === "backTo60").toBe(
          before.durationMinutes === 30 && state.durationMinutes === 60
        )
        expect(events).toHaveLength(
          before.durationMinutes === state.durationMinutes ? 0 : 1
        )
      }
    }
  })
})

test("does not change its input", () => {
  const frozen = Object.freeze({
    ...shortened,
    answers: Object.freeze({ ...QUICK }),
  })
  expect(() => answer(frozen, FULL)).not.toThrow()
  expect(() => keep(frozen)).not.toThrow()
})
