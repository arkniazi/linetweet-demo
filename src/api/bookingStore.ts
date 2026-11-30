import { z } from "zod"

import { createSeedBooking, SEED_ID } from "@/api/seedBooking"
import { bookingSchema, type Booking } from "@/features/booking/schemas"

const STORAGE_KEY = "hearing-test-demo:booking"

const storedBookingSchema = bookingSchema
  .extend({ id: z.literal(SEED_ID) })
  .refine(({ startsAt }) => Date.parse(startsAt) > Date.now())

/** Holds the booking only while localStorage does not accept it. */
let fallback: string | undefined

function readStored(): unknown {
  try {
    return JSON.parse(fallback ?? localStorage.getItem(STORAGE_KEY) ?? "null")
  } catch {
    return null
  }
}

export function saveBooking(booking: Booking): Booking {
  const json = JSON.stringify(booking)
  try {
    localStorage.setItem(STORAGE_KEY, json)
    fallback = undefined
  } catch {
    fallback = json
  }
  return booking
}

/** Missing, corrupt, outdated or past data is replaced by a fresh seed. */
export function loadBooking(): Booking {
  const stored = storedBookingSchema.safeParse(readStored())
  return stored.success ? stored.data : saveBooking(createSeedBooking())
}
