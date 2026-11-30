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

const shortened = answer(initialDurationState, QUICK)
const kept = keep(shortened)
const backTo60 = answer(shortened, FULL)

describe("changing answers", () => {
  test.each([
    ["quick check", QUICK],
    ["recently tested wearer", WEARER],
  ])("%s switches to 30 at once", (_name, answers) => {
    expect(answer(initialDurationState, answers)).toEqual({
      answers,
      durationMinutes: 30,
      notice: "shortened",
      keep60: false,
    })
  })

  test("a non-qualifying answer stays at 60 and says nothing", () => {
    expect(answer(initialDurationState, FULL)).toEqual({
      answers: FULL,
      durationMinutes: 60,
      notice: null,
      keep60: false,
    })
  })

  test("moving between qualifying answers stays at 30", () => {
    const state = answer(shortened, WEARER)
    expect(state).toMatchObject({ durationMinutes: 30, notice: "shortened" })
  })

  test.each<[string, Answers, Answers]>([
    ["changed", QUICK, FULL],
    ["cleared", QUICK, {}],
    ["cleared with an undefined key", QUICK, { need: undefined }],
    ["overruled by asking for the full test", WEARER, { ...WEARER, ...FULL }],
  ])("a qualifying answer that is %s goes back to 60", (_name, from, to) => {
    const before = answer(initialDurationState, from)
    expect(answer(before, to)).toEqual({
      answers: compactAnswers(to),
      durationMinutes: 60,
      notice: "backTo60",
      keep60: false,
    })
  })

  test("the backTo60 notice goes away with the next change that stays at 60", () => {
    const state = answer(backTo60, { need: "notSure" })
    expect(state).toMatchObject({ durationMinutes: 60, notice: null })
  })

  test("qualifying again after backTo60 switches to 30 again", () => {
    const state = answer(backTo60, QUICK)
    expect(state).toEqual(shortened)
  })

  test.each([
    ["initial", initialDurationState],
    ["shortened", shortened],
    ["kept60", kept],
    ["backTo60", backTo60],
  ])("the same answers again change nothing when %s", (_name, state) => {
    const same = { wearsHearingAids: undefined, ...state.answers }
    expect(answer(state, same)).toBe(state)
  })
})

describe("keep 60", () => {
  test("goes back to 60 and remembers the choice", () => {
    expect(keep(shortened)).toEqual({
      answers: QUICK,
      durationMinutes: 60,
      notice: "kept60",
      keep60: true,
    })
  })

  test.each([
    ["initial", initialDurationState],
    ["kept60", kept],
    ["backTo60", backTo60],
  ])("does nothing when already at 60 (%s)", (_name, state) => {
    expect(keep(state)).toBe(state)
  })

  test("a real change to other qualifying answers is evaluated again", () => {
    const state = answer(kept, WEARER)
    expect(state).toMatchObject({
      durationMinutes: 30,
      notice: "shortened",
      keep60: false,
    })
  })

  test("a change to non-qualifying answers forgets the choice ", () => {
    const state = answer(kept, FULL)
    expect(state).toMatchObject({
      durationMinutes: 60,
      notice: null,
      keep60: false,
    })
  })
})

describe("reapplying a failed change", () => {
  const reapply = (answers: Answers, durationMinutes: DurationMinutes) =>
    nextDurationState(initialDurationState, {
      type: "reapplied",
      patch: { answers, durationMinutes },
    })

  test("a switch to 30", () => {
    expect(reapply(QUICK, 30)).toEqual(shortened)
  })

  test("keep 60, when the answers behind it were lost too", () => {
    expect(reapply(QUICK, 60)).toEqual(kept)
  })

  test("a non-qualifying answer", () => {
    expect(reapply(FULL, 60)).toMatchObject({ answers: FULL, notice: null })
  })

  test("back to 60 says so again", () => {
    expect(
      nextDurationState(shortened, {
        type: "reapplied",
        patch: { answers: FULL, durationMinutes: 60 },
      })
    ).toEqual(backTo60)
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
    const state = hydrate(answers, durationMinutes)
    expect(state).toMatchObject({ answers, durationMinutes, ...expected })
  })

  test("a kept 60 survives a reload and the same answer again", () => {
    const reloaded = hydrate(kept.answers, kept.durationMinutes)
    expect(reloaded).toEqual(kept)
    expect(answer(reloaded, QUICK)).toBe(reloaded)
  })

  test("undo works after a reload at 30", () => {
    expect(keep(hydrate(QUICK, 30))).toEqual(kept)
  })

  test("refetching the same booking keeps the notice on screen", () => {
    const state = nextDurationState(backTo60, {
      type: "hydrated",
      booking: { answers: FULL, durationMinutes: 60 },
    })
    expect(state).toBe(backTo60)
  })

  test("a booking that differs replaces the optimistic state", () => {
    const state = nextDurationState(shortened, {
      type: "hydrated",
      booking: { answers: {}, durationMinutes: 60 },
    })
    expect(state).toEqual(initialDurationState)
  })
})

describe("every pair of answers", () => {
  test.each(["as calculated", "after keep 60"])("%s", (start) => {
    for (const from of ALL_ANSWERS) {
      const calculated = hydrate(from, calculateDuration(from))
      const before = start === "after keep 60" ? keep(calculated) : calculated

      for (const to of ALL_ANSWERS) {
        const state = answer(before, to)
        if (from === to) {
          expect(state).toBe(before)
          continue
        }
        expect(state.keep60).toBe(false)
        expect(state.durationMinutes).toBe(calculateDuration(to))
        expect(state.notice === "shortened").toBe(state.durationMinutes === 30)
        expect(state.notice === "backTo60").toBe(
          before.durationMinutes === 30 && state.durationMinutes === 60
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
