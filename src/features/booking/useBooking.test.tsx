import { QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { getBooking } from "@/api/bookingApi"
import { resetMockConfig, setMockConfig } from "@/api/mockConfig"
import type { Booking, BookingPatch } from "@/features/booking/schemas"
import {
  bookingKey,
  useBooking,
  useUpdateBooking,
} from "@/features/booking/useBooking"
import { createQueryClient } from "@/lib/queryClient"

type Outcome = "ok" | "fail"

const unanswered: BookingPatch = { answers: {}, durationMinutes: 60 }
const quick: BookingPatch = { answers: { need: "quick" }, durationMinutes: 30 }
const full: BookingPatch = { answers: { need: "full" }, durationMinutes: 60 }

beforeEach(() => {
  setMockConfig({ failureRate: 0, minLatencyMs: 0, maxLatencyMs: 0 })
})
afterEach(resetMockConfig)

/** Scripts the next requests. The server draws the latency first, then the outcome. */
function script(method: "GET" | "PATCH", ...outcomes: Outcome[]) {
  const draws = outcomes.flatMap((outcome) => [0, outcome === "ok" ? 1 : 0])
  setMockConfig({
    failureRate: 0.5,
    failOn: [method],
    random: () => draws.shift() ?? 1,
  })
}

function renderBooking(id = "demo") {
  const queryClient = createQueryClient()
  const { result } = renderHook(
    () => ({ booking: useBooking(id), update: useUpdateBooking(id) }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    }
  )
  const cached = () => queryClient.getQueryData<Booking>(bookingKey(id))

  /** Collects every change of the cached "need" answer from now on. */
  const recordShown = () => {
    const shown: (string | undefined)[] = []
    queryClient.getQueryCache().subscribe(() => {
      const need = cached()?.answers.need
      if (shown.length === 0 || need !== shown.at(-1)) shown.push(need)
    })
    return shown
  }
  return { result, queryClient, cached, recordShown }
}

async function renderLoadedBooking() {
  const rendered = renderBooking()
  await waitFor(() =>
    expect(rendered.result.current.booking.isSuccess).toBe(true)
  )
  return rendered
}

describe("useBooking", () => {
  test("recovers from one failed load by itself", async () => {
    script("GET", "fail", "ok")
    const { cached } = await renderLoadedBooking()
    expect(cached()?.id).toBe("demo")
  })

  test("surfaces a second failure and loads on refetch", async () => {
    script("GET", "fail", "fail", "ok")
    const { result } = renderBooking()
    await waitFor(() => expect(result.current.booking.status).toBe("error"))

    await act(() => result.current.booking.refetch())
    await waitFor(() => expect(result.current.booking.status).toBe("success"))
  })

  test("does not retry an unknown booking", async () => {
    const { result } = renderBooking("other")
    await waitFor(() => expect(result.current.booking.isError).toBe(true))
    expect(result.current.booking.failureCount).toBe(1)
  })
})

describe("useUpdateBooking", () => {
  test("shows the update before the server confirms it", async () => {
    const { result, cached } = await renderLoadedBooking()
    let shownWhenSent: Booking | undefined
    setMockConfig({
      random: () => {
        shownWhenSent ??= cached()
        return 1
      },
    })
    act(() => result.current.update.mutate(quick))
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true))

    expect(shownWhenSent).toMatchObject(quick)
    expect(await getBooking("demo")).toMatchObject(quick)
  })

  test("an update cancels a load that could overwrite it", async () => {
    const { result, recordShown } = await renderLoadedBooking()
    const shown = recordShown()
    act(() => {
      void result.current.booking.refetch()
      result.current.update.mutate(quick)
    })
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true))
    expect(shown.slice(shown.indexOf("quick"))).toEqual(["quick"])
  })

  test("rolls back a failure and is sent again only on request", async () => {
    const { result, cached } = await renderLoadedBooking()
    script("PATCH", "fail", "ok")
    act(() => result.current.update.mutate(quick))
    await waitFor(() => expect(result.current.update.isError).toBe(true))
    expect(result.current.update.failureCount).toBe(1)
    expect(cached()).toMatchObject(unanswered)
    expect(cached()?.answers).toEqual({})

    act(() => {
      const { mutate, variables } = result.current.update
      if (variables) mutate(variables)
    })
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true))
    expect(cached()).toMatchObject(quick)
    expect(await getBooking("demo")).toMatchObject(quick)
  })

  test.each<{ first: Outcome; second: Outcome; end: BookingPatch }>([
    { first: "ok", second: "ok", end: full },
    { first: "fail", second: "ok", end: full },
    { first: "ok", second: "fail", end: quick },
    { first: "fail", second: "fail", end: unanswered },
  ])("two quick updates: $first, $second", async ({ first, second, end }) => {
    const { result, cached, recordShown } = await renderLoadedBooking()
    script("PATCH", first, second)
    const shown = recordShown()
    act(() => {
      result.current.update.mutate(quick)
      result.current.update.mutate(full)
    })
    await waitFor(() =>
      expect(result.current.update.status).toBe(
        second === "ok" ? "success" : "error"
      )
    )

    // The first update never comes back while the second one is pending.
    const fromSecond = shown.slice(shown.indexOf("full"))
    expect(fromSecond).toEqual(
      end === full ? ["full"] : ["full", end.answers.need]
    )
    expect(cached()).toEqual(await getBooking("demo"))
    expect(cached()?.answers).toEqual(end.answers)
    expect(cached()?.durationMinutes).toBe(end.durationMinutes)
  })

  test("keeps showing the second update after the first one settled", async () => {
    const { result, queryClient, cached } = await renderLoadedBooking()
    script("PATCH", "fail", "ok")

    let shownWhenFirstFailed: Booking | undefined
    queryClient.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") {
        shownWhenFirstFailed = cached()
      }
    })
    act(() => {
      result.current.update.mutate(quick)
      result.current.update.mutate(full)
    })
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true))
    expect(shownWhenFirstFailed).toMatchObject(full)
  })

  test("rolls back past a failed update that another one was based on", async () => {
    const { result, cached } = await renderLoadedBooking()
    let draws = 0
    setMockConfig({
      failureRate: 1,
      failOn: ["PATCH"],
      random: () => {
        // The first draw happens when the first update is in flight.
        if (draws++ === 0) result.current.update.mutate(full)
        return 0
      },
    })
    act(() => result.current.update.mutate(quick))

    await waitFor(() => expect(result.current.update.variables).toBe(full))
    await waitFor(() => expect(result.current.update.isError).toBe(true))
    expect(cached()?.answers).toEqual({})
  })

  test("retries the latest update when both failed", async () => {
    const { result } = await renderLoadedBooking()
    script("PATCH", "fail", "fail", "ok")
    act(() => {
      result.current.update.mutate(quick)
      result.current.update.mutate(full)
    })
    await waitFor(() => expect(result.current.update.isError).toBe(true))

    act(() => {
      const { mutate, variables } = result.current.update
      if (variables) mutate(variables)
    })
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true))
    expect(await getBooking("demo")).toMatchObject(full)
  })
})
