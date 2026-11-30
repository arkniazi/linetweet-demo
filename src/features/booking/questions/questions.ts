import type { Answers } from "@/features/booking/schemas"
import type { MessageKey } from "@/i18n"

export type QuestionId = keyof Answers

type QuestionMessageKey = Extract<MessageKey, `questions.${string}`>

/** Distributes over the ids, so an option only fits the question that accepts it. */
export type Question = {
  [Id in QuestionId]-?: {
    id: Id
    legend: QuestionMessageKey
    options: readonly {
      value: NonNullable<Answers[Id]>
      label: QuestionMessageKey
    }[]
  }
}[QuestionId]

export const QUESTIONS: readonly Question[] = [
  {
    id: "wearsHearingAids",
    legend: "questions.wearsHearingAids",
    options: [
      { value: "yes", label: "questions.wearsHearingAids.yes" },
      { value: "no", label: "questions.wearsHearingAids.no" },
    ],
  },
  {
    id: "testedRecently",
    legend: "questions.testedRecently",
    options: [
      { value: "yes", label: "questions.testedRecently.yes" },
      { value: "no", label: "questions.testedRecently.no" },
      { value: "notSure", label: "questions.testedRecently.notSure" },
    ],
  },
  {
    id: "need",
    legend: "questions.need",
    options: [
      { value: "full", label: "questions.need.full" },
      { value: "quick", label: "questions.need.quick" },
      { value: "notSure", label: "questions.need.notSure" },
    ],
  },
]
