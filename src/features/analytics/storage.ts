import { z } from "zod"
import type { PersistStorage } from "zustand/middleware"

import {
  analyticsEventSchema,
  type AnalyticsEvent,
} from "@/features/analytics/events"

export const STORAGE_KEY = "hearing-test.analytics"
export const STORAGE_VERSION = 1

export interface AnalyticsState {
  events: AnalyticsEvent[]
}

const envelopeSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  state: z.object({ events: z.array(z.unknown()) }),
})

/** Set while writes fail (private mode, quota), so this tab keeps counting without storage. */
let memory: AnalyticsEvent[] | null = null

/** Never throws. Unreadable data counts as empty; one bad event does not discard the rest. */
export function readEvents(): AnalyticsEvent[] {
  if (memory) return memory
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
    const envelope = envelopeSchema.safeParse(raw)
    if (!envelope.success) return []
    return envelope.data.state.events.flatMap((candidate) => {
      const event = analyticsEventSchema.safeParse(candidate)
      return event.success ? [event.data] : []
    })
  } catch {
    return []
  }
}

/** Analytics must never break a confirmed booking, so nothing here throws. */
export const analyticsStorage: PersistStorage<AnalyticsState> = {
  getItem: () => ({
    state: { events: readEvents() },
    version: STORAGE_VERSION,
  }),
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, JSON.stringify(value))
      memory = null
    } catch {
      memory = value.state.events
    }
  },
  removeItem: (name) => {
    memory = null
    try {
      localStorage.removeItem(name)
    } catch {
      // Storage is unavailable, so there is nothing to remove.
    }
  },
}
