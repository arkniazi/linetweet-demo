import { describe, expect, test } from "vitest"

import { calculateDuration } from "@/features/booking/calculateDuration"
import type { Answers } from "@/features/booking/schemas"

const WEARS = [undefined, "yes", "no"] as const
const TESTED = [undefined, "yes", "no", "notSure"] as const
const NEED = [undefined, "full", "quick", "notSure"] as const

describe("calculateDuration", () => {
  test.each<[string, Answers, 30 | 60]>([
    ["nothing answered", {}, 60],
    ["explicitly undefined", { need: undefined }, 60],
    ["quick check alone", { need: "quick" }, 30],
    [
      "quick check, new customer",
      { wearsHearingAids: "no", testedRecently: "no", need: "quick" },
      30,
    ],
    [
      "quick check outweighs not sure",
      { testedRecently: "notSure", need: "quick" },
      30,
    ],
    [
      "wearer with a recent test",
      { wearsHearingAids: "yes", testedRecently: "yes" },
      30,
    ],
    [
      "wearer with a recent test, need not sure",
      { wearsHearingAids: "yes", testedRecently: "yes", need: "notSure" },
      30,
    ],
    // As briefed: either rule is enough, even next to "full". Open product question, see README.
    [
      "wearer with a recent test who asks for a full test",
      { wearsHearingAids: "yes", testedRecently: "yes", need: "full" },
      30,
    ],
    ["wearer, test not answered", { wearsHearingAids: "yes" }, 60],
    ["recent test, wearing not answered", { testedRecently: "yes" }, 60],
    [
      "wearer without a recent test",
      { wearsHearingAids: "yes", testedRecently: "no" },
      60,
    ],
    [
      "wearer, test not sure",
      { wearsHearingAids: "yes", testedRecently: "notSure" },
      60,
    ],
    [
      "recent test, not a wearer",
      { wearsHearingAids: "no", testedRecently: "yes" },
      60,
    ],
    ["full test alone", { need: "full" }, 60],
    ["need not sure alone", { need: "notSure" }, 60],
    [
      "not sure everywhere it can be",
      { testedRecently: "notSure", need: "notSure" },
      60,
    ],
  ])("%s", (_name, answers, expected) => {
    expect(calculateDuration(answers)).toBe(expected)
  })

  test("shortens exactly 15 of the 48 possible answer combinations", () => {
    const shortened = WEARS.flatMap((wearsHearingAids) =>
      TESTED.flatMap((testedRecently) =>
        NEED.map((need) => ({ wearsHearingAids, testedRecently, need }))
      )
    ).filter((answers) => calculateDuration(answers) === 30)

    // 12 with "quick", plus the 3 other needs of a recently tested wearer.
    expect(shortened).toHaveLength(15)
  })

  test("does not change its input", () => {
    const answers: Answers = Object.freeze({ need: "quick" })
    expect(() => calculateDuration(answers)).not.toThrow()
  })
})
