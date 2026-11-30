import type { Answers, DurationMinutes } from "@/features/booking/schemas"

/**
 * The duration rule. 60 minutes is the safe default: "not sure" and unanswered never shorten a booking,
 * and neither does an explicit request for the full test.
 *
 * In production this must also run on the server, which decides the duration itself:
 * the client cannot be trusted. Here it runs there through `bookingPatchSchema`.
 */
export function calculateDuration(answers: Answers): DurationMinutes {
  if (answers.need === "full") return 60

  const wantsQuickCheck = answers.need === "quick"
  const isRecentlyTestedWearer =
    answers.wearsHearingAids === "yes" && answers.testedRecently === "yes"

  return wantsQuickCheck || isRecentlyTestedWearer ? 30 : 60
}
