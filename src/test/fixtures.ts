import type { Booking } from "@/features/booking/schemas"

export const bookingFixture: Booking = {
  id: "demo",
  reference: "DH-4827",
  startsAt: "2026-12-08T10:00:00+01:00",
  staffName: "Jana Vogel",
  store: {
    name: "Demo Hörakustik",
    street: "Musterstraße 12",
    city: "10115 Berlin",
  },
  answers: {},
  durationMinutes: 60,
}
