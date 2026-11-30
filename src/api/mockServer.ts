import { z } from "zod"

import { loadBooking, saveBooking } from "@/api/bookingStore"
import { getMockConfig, type MockMethod } from "@/api/mockConfig"
import { bookingPatchSchema } from "@/features/booking/schemas"

export interface MockRequest {
  method: MockMethod
  id: unknown
  /** Decoded JSON. The server does not trust it. */
  body?: unknown
}

export interface MockResponse {
  status: number
  body: unknown
}

const idSchema = z.string().regex(/^[\w-]+$/)

/** Stands in for `GET /booking/:id` and `PATCH /booking/:id`. */
export async function handleRequest(
  request: MockRequest
): Promise<MockResponse> {
  const { failureRate, failOn, minLatencyMs, maxLatencyMs, random } =
    getMockConfig()

  const latencyMs = minLatencyMs + random() * (maxLatencyMs - minLatencyMs)
  await new Promise((resolve) => setTimeout(resolve, latencyMs))

  // Fails before the request is handled, so a failed request never writes.
  if (failOn.includes(request.method) && random() < failureRate) {
    return errorResponse(503, "Service unavailable")
  }

  const id = idSchema.safeParse(request.id)
  if (!id.success) return errorResponse(400, "Invalid booking id")

  const booking = loadBooking()
  if (booking.id !== id.data) return errorResponse(404, "Booking not found")
  if (request.method === "GET") return { status: 200, body: booking }

  // In production the duration rule must also run on the server, because the client
  // cannot be trusted. bookingPatchSchema enforces it here.
  const patch = bookingPatchSchema.safeParse(request.body)
  if (!patch.success) return errorResponse(400, z.prettifyError(patch.error))

  return { status: 200, body: saveBooking({ ...booking, ...patch.data }) }
}

function errorResponse(status: number, message: string): MockResponse {
  return { status, body: { message } }
}
