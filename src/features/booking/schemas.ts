import { z } from "zod"

import { calculateDuration } from "@/features/booking/calculateDuration"

/** Every question is optional: a missing key means "not answered". */
export const answersSchema = z.strictObject({
  wearsHearingAids: z.enum(["yes", "no"]).optional(),
  testedRecently: z.enum(["yes", "no", "notSure"]).optional(),
  need: z.enum(["full", "quick", "notSure"]).optional(),
})
export type Answers = z.infer<typeof answersSchema>

export const durationSchema = z.union([z.literal(30), z.literal(60)])
export type DurationMinutes = z.infer<typeof durationSchema>

export const bookingSchema = z.object({
  id: z.string().min(1),
  reference: z.string().min(1),
  startsAt: z.iso.datetime({ offset: true }),
  staffName: z.string().min(1),
  store: z.object({
    name: z.string().min(1),
    street: z.string().min(1),
    city: z.string().min(1),
  }),
  answers: answersSchema,
  durationMinutes: durationSchema,
})
export type Booking = z.infer<typeof bookingSchema>

/**
 * Body of PATCH /booking/:id, parsed on the client before sending and again on the server.
 * 60 minutes is always allowed, because the customer may keep it. 30 must be earned by the answers.
 */
export const bookingPatchSchema = z
  .strictObject({ answers: answersSchema, durationMinutes: durationSchema })
  .refine(
    ({ answers, durationMinutes }) =>
      durationMinutes === 60 || calculateDuration(answers) === 30,
    {
      path: ["durationMinutes"],
      error: "Answers do not qualify for 30 minutes",
    }
  )
export type BookingPatch = z.infer<typeof bookingPatchSchema>
