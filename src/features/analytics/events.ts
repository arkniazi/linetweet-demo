import { z } from "zod"

import { answersSchema } from "@/features/booking/schemas"

export const questionIdSchema = answersSchema.keyof()
export type QuestionId = z.infer<typeof questionIdSchema>

const base = {
  /** One per browser tab, kept across reloads. Not linked to a customer or booking. */
  sessionId: z.string().min(1),
  /** Milliseconds since the epoch. */
  timestamp: z.int().nonnegative(),
  source: z.enum(["live", "demo"]),
}

/**
 * Strict objects on purpose: answers are health-related data, so an event that
 * carries anything beyond these fields, such as the answer itself, is rejected.
 */
export const analyticsEventSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...base, type: z.literal("questions_viewed") }),
  z.strictObject({
    ...base,
    type: z.literal("question_answered"),
    questionId: questionIdSchema,
  }),
  z.strictObject({ ...base, type: z.literal("duration_switched_to_30") }),
  z.strictObject({
    ...base,
    type: z.literal("switch_reverted_to_60"),
    cause: z.enum(["keep60", "answerChanged"]),
  }),
  z.strictObject({ ...base, type: z.literal("questions_skipped") }),
])
export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>

type DistributiveOmit<T, Key extends PropertyKey> = T extends unknown
  ? Omit<T, Key>
  : never

/** What callers report. Session, time and source are added by `track`. */
export type TrackedEvent = DistributiveOmit<AnalyticsEvent, keyof typeof base>
