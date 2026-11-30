import { z } from "zod"

import { compactAnswers } from "@/features/booking/questions/durationState"
import { answersSchema, type Answers } from "@/features/booking/schemas"

/**
 * A form needs a value for "not answered": React Hook Form reads `undefined` as
 * "use the default", so a cleared answer would come back. `Answers` leaves the key out.
 */
export const answersFormSchema = z
  .strictObject({
    wearsHearingAids: answersSchema.shape.wearsHearingAids.unwrap().nullable(),
    testedRecently: answersSchema.shape.testedRecently.unwrap().nullable(),
    need: answersSchema.shape.need.unwrap().nullable(),
  })
  .transform(compactAnswers)
  .pipe(answersSchema)

export type AnswersFormValues = z.input<typeof answersFormSchema>

export function toFormValues(answers: Answers): AnswersFormValues {
  return {
    wearsHearingAids: answers.wearsHearingAids ?? null,
    testedRecently: answers.testedRecently ?? null,
    need: answers.need ?? null,
  }
}
