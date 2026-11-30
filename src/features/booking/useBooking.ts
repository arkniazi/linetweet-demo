import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { getBooking, updateBooking } from "@/api/bookingApi"
import type { Booking, BookingPatch } from "@/features/booking/schemas"

export const bookingKey = (id: string) => ["booking", id] as const

/** Last state confirmed by the server, kept while optimistic updates are on top of it. */
const confirmedKey = (id: string) => ["confirmedBooking", id] as const

export function useBooking(id: string) {
  return useQuery({
    queryKey: bookingKey(id),
    queryFn: () => getBooking(id),
  })
}

/**
 * Saves answers and duration, showing them before the server confirms.
 *
 * The scope sends updates one at a time, in order, but `onMutate` runs immediately. The
 * cache therefore shows the newest update until the last one settles, and only then takes
 * the last confirmed state. Restoring a snapshot per update would undo newer updates.
 *
 * `retry` resends the latest update if it failed. A failure that was followed by a newer
 * update needs no retry, because every patch replaces the whole answer set. That history
 * is per hook call, so share one call per page.
 */
export function useUpdateBooking(id: string) {
  const queryClient = useQueryClient()
  const mutationKey = ["updateBooking", id]
  const isOnlyPendingUpdate = () =>
    queryClient.isMutating({ mutationKey }) === 1

  const mutation = useMutation({
    mutationKey,
    scope: { id: `booking-${id}` },
    mutationFn: (patch: BookingPatch) => updateBooking(id, patch),
    onMutate: async (patch) => {
      // Before the first await: a second update may start while this one waits.
      if (isOnlyPendingUpdate()) {
        queryClient.setQueryData(
          confirmedKey(id),
          queryClient.getQueryData<Booking>(bookingKey(id))
        )
      }
      await queryClient.cancelQueries({ queryKey: bookingKey(id) })
      queryClient.setQueryData<Booking>(
        bookingKey(id),
        (booking) => booking && { ...booking, ...patch }
      )
    },
    onSuccess: (booking) => {
      queryClient.setQueryData(confirmedKey(id), booking)
    },
    onSettled: () => {
      if (isOnlyPendingUpdate()) {
        queryClient.setQueryData(
          bookingKey(id),
          queryClient.getQueryData<Booking>(confirmedKey(id))
        )
      }
    },
  })

  const { mutate, isError, variables } = mutation
  return {
    ...mutation,
    retry: () => {
      if (isError) mutate(variables)
    },
  }
}
