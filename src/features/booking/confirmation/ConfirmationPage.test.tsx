import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ConfirmationPage } from "@/features/booking/confirmation/ConfirmationPage"
import { useLocaleStore } from "@/features/locale/localeStore"
import { bookingFixture } from "@/test/fixtures"

const onReload = vi.fn()
const title = () => screen.getByRole("heading", { level: 1 })
const field = (label: string) =>
  screen.getByText(label, { selector: "dt" }).nextElementSibling

function ready(durationMinutes: 30 | 60 = 60) {
  return (
    <ConfirmationPage
      status="ready"
      booking={{ ...bookingFixture, durationMinutes }}
      onReload={onReload}
    >
      <p>Questions card</p>
    </ConfirmationPage>
  )
}

beforeEach(() => {
  onReload.mockReset()
  useLocaleStore.setState({ locale: "en" })
})

describe("ready", () => {
  test("confirms the appointment in the only h1 and shows the children", () => {
    render(ready())
    expect(title()).toHaveAccessibleName("Your appointment is confirmed.")
    expect(screen.getByText("Questions card")).toBeInTheDocument()
  })

  test("shows every field of the summary", () => {
    render(ready())
    expect(field("Date")).toHaveTextContent(/Tuesday,? 8 December 2026/)
    expect(field("Time")).toHaveTextContent("10:00–11:00")
    expect(field("Duration")).toHaveTextContent("60 minutes")
    expect(field("Address")).toHaveTextContent("Musterstraße 12")
    expect(field("Address")).toHaveTextContent("10115 Berlin")
    expect(field("Service")).toHaveTextContent("Hearing test")
    expect(field("With")).toHaveTextContent("Jana Vogel")
    expect(field("Booking reference")).toHaveTextContent("DH-4827")
  })

  test("switches all text to German, and back", async () => {
    const { container } = render(ready())
    const english = container.textContent

    await userEvent.click(screen.getByRole("button", { name: "Deutsch" }))

    expect(document.documentElement).toHaveAttribute("lang", "de")
    expect(title()).toHaveAccessibleName("Ihr Termin ist bestätigt.")
    expect(field("Datum")).toHaveTextContent("Dienstag, 8. Dezember 2026")
    expect(field("Uhrzeit")).toHaveTextContent("10:00–11:00 Uhr")
    expect(field("Dauer")).toHaveTextContent("60 Minuten")
    expect(field("Adresse")).toHaveTextContent("10115 Berlin")
    expect(field("Leistung")).toHaveTextContent("Hörtest")
    expect(field("Bei")).toHaveTextContent("Jana Vogel")
    expect(field("Buchungsnummer")).toHaveTextContent("DH-4827")
    expect(screen.getByRole("group", { name: "Sprache" })).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "English" }))
    expect(container.textContent).toBe(english)
    expect(document.documentElement).toHaveAttribute("lang", "en")
  })

  test("animates time and duration only when the duration changes", async () => {
    const { rerender } = render(ready(60))
    const values = () => [
      screen.getByText(/^10:00–/),
      screen.getByText(/^\d\d (minutes|Minuten)$/),
    ]
    values().forEach((el) => expect(el).not.toHaveClass("animate-in"))

    await userEvent.click(screen.getByRole("button", { name: "Deutsch" }))
    values().forEach((el) => expect(el).not.toHaveClass("animate-in"))

    rerender(ready(30))
    expect(field("Uhrzeit")).toHaveTextContent("10:00–10:30 Uhr")
    expect(field("Dauer")).toHaveTextContent("30 Minuten")
    values().forEach((el) => expect(el).toHaveClass("animate-in"))
  })
})

describe("loading", () => {
  test("is announced and does not claim a confirmation yet", () => {
    render(
      <ConfirmationPage status="loading" onReload={onReload}>
        <p>Questions card</p>
      </ConfirmationPage>
    )
    expect(
      within(screen.getByRole("status")).getByText("Loading your appointment")
    ).toBeInTheDocument()
    expect(title()).toHaveAccessibleName("Your appointment")
    expect(
      screen.getByRole("region", { name: "Your appointment" })
    ).toHaveAttribute("aria-busy", "true")
    expect(screen.queryByText("Questions card")).not.toBeInTheDocument()
  })

  test("announces the confirmation in the same live region", () => {
    const { rerender } = render(
      <ConfirmationPage status="loading" onReload={onReload} />
    )
    const region = screen.getByRole("status")
    rerender(ready())
    expect(screen.getByRole("status")).toBe(region)
    expect(region).toHaveTextContent(/^Your appointment is confirmed\.$/)
    expect(
      screen.getByRole("region", { name: "Your appointment" })
    ).toHaveAttribute("aria-busy", "false")
  })
})

describe("error", () => {
  test("says the booking still stands and offers a reload", async () => {
    render(
      <ConfirmationPage status="error" onReload={onReload}>
        <p>Questions card</p>
      </ConfirmationPage>
    )
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We could not load your appointment. It is still booked."
    )
    expect(title()).toHaveAccessibleName("Your appointment")
    expect(screen.queryByText("Questions card")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Load again" }))
    expect(onReload).toHaveBeenCalledOnce()
    expect(title()).toHaveFocus()
  })
})
