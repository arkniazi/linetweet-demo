import { z } from "zod"

import { handleRequest, type MockRequest } from "@/api/mockServer"
import {
  bookingPatchSchema,
  bookingSchema,
  type Booking,
  type BookingPatch,
} from "@/features/booking/schemas"

const errorBodySchema = z.object({ message: z.string() })

export class ApiError extends Error {
  override readonly name = "ApiError"
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function getBooking(id: string): Promise<Booking> {
  return requestBooking({ method: "GET", id })
}

export async function updateBooking(
  id: string,
  patch: BookingPatch
): Promise<Booking> {
  const body = bookingPatchSchema.parse(patch)
  return requestBooking({ method: "PATCH", id, body })
}

async function requestBooking(request: MockRequest): Promise<Booking> {
  const { status, body } = await handleRequest(request)
  if (status !== 200) {
    const parsed = errorBodySchema.safeParse(body)
    throw new ApiError(
      status,
      parsed.success ? parsed.data.message : "Request failed"
    )
  }
  return bookingSchema.parse(body)
}
