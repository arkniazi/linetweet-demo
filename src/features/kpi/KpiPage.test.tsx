import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, test } from "vitest"

import {
  resetAnalytics,
  seedDemoSessions,
  startSession,
  track,
  useAnalyticsStore,
} from "@/features/analytics/store"
import { computeKpis } from "@/features/kpi/computeKpis"
import { KpiPage } from "@/features/kpi/KpiPage"

const DEMO_NOTICE = /Demo data included/
const button = (name: string) => screen.getByRole("button", { name })
const kpis = () => computeKpis(useAnalyticsStore.getState().events)

function tile(label: string) {
  const list = document.querySelector("dl")
  if (!list) throw new Error("No tiles on the page")
  const term = within(list).getByText(label)
  return within(term.parentElement ?? list)
}

beforeEach(() => {
  resetAnalytics()
  startSession()
})

describe("empty", () => {
  test("says so, offers demo data and has nothing to reset", () => {
    render(<KpiPage locale="en" />)

    expect(
      screen.getByRole("heading", { name: "No confirmations yet" })
    ).toBeVisible()
    expect(button("Seed demo data")).toBeVisible()
    expect(screen.queryByRole("button", { name: "Reset" })).toBeNull()
    expect(screen.queryByText(DEMO_NOTICE)).toBeNull()
  })

  test("is labelled as internal, has one h1 and links back", () => {
    render(<KpiPage locale="en" confirmationHref="/?lang=en" />)

    expect(screen.getByText("Internal staff view")).toBeVisible()
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole("link", { name: "Back to the confirmation page" })
    ).toHaveAttribute("href", "/?lang=en")
  })
})

describe("with data", () => {
  test("seeding shows the numbers and the demo notice, and is announced", async () => {
    render(<KpiPage locale="en" />)
    await userEvent.click(button("Seed demo data"))

    const { answered, finallyShortened, staffMinutesFreed } = kpis()
    expect(
      tile("Answer rate").getByText(
        `${answered} of 200 confirmations got at least one answer.`
      )
    ).toBeVisible()
    expect(
      tile("Staff minutes freed").getByText(
        staffMinutesFreed.toLocaleString("en-GB")
      )
    ).toBeVisible()
    expect(staffMinutesFreed).toBe(finallyShortened * 30)

    const steps = screen.getAllByRole("listitem")
    expect(steps.map((step) => step.textContent)).toEqual([
      "Questions seen200 (100%)",
      expect.stringMatching(/^At least one answer\d+ \(\d+%\)$/),
      expect.stringMatching(/^Shortened at least once\d+ \(\d+%\)$/),
      expect.stringMatching(/^Still at 30 minutes\d+ \(\d+%\)$/),
    ])
    expect(screen.getByText(DEMO_NOTICE)).toHaveTextContent("200 of 200")
    expect(screen.getByRole("status")).toHaveTextContent(
      "Demo data added. Confirmations in total: 200."
    )
  })

  test("live data only: no demo notice, singular text, no data for the revert rate", () => {
    track({ type: "questions_viewed" })
    render(<KpiPage locale="en" />)

    expect(screen.queryByText(DEMO_NOTICE)).toBeNull()
    expect(
      tile("Answer rate").getByText(
        "0 of 1 confirmation got at least one answer."
      )
    ).toBeVisible()
    expect(tile("Revert rate").getByText("No data yet")).toBeVisible()
    expect(document.body).not.toHaveTextContent(/NaN|—/)
  })

  test("follows new events while open", () => {
    track({ type: "questions_viewed" })
    render(<KpiPage locale="en" />)
    act(() => {
      track({ type: "question_answered", questionId: "need" })
      track({ type: "duration_switched_to_30" })
    })
    expect(tile("Staff minutes freed").getByText("30")).toBeVisible()
  })

  test("German uses German text and number formats", () => {
    seedDemoSessions()
    render(<KpiPage locale="de" />)

    expect(screen.getByText("Interne Ansicht für Mitarbeitende")).toBeVisible()
    expect(
      tile("Gewonnene Arbeitsminuten").getByText(
        kpis().staffMinutesFreed.toLocaleString("de-DE")
      )
    ).toBeVisible()
    expect(tile("Antwortquote").getByText(/^\d+\s%$/)).toBeVisible()
  })
})

describe("reset", () => {
  beforeEach(() => {
    seedDemoSessions()
  })

  test("asks first, then clears everything and moves focus on", async () => {
    render(<KpiPage locale="en" />)
    await userEvent.click(button("Reset"))

    expect(
      screen.getByRole("group", { name: "Delete all data in this browser?" })
    ).toHaveAccessibleDescription(/0 live, 200 demo/)
    expect(kpis().confirmations).toBe(200)

    await userEvent.click(button("Delete all data"))
    expect(kpis().confirmations).toBe(0)
    expect(
      screen.getByRole("heading", { name: "No confirmations yet" })
    ).toBeVisible()
    expect(screen.getByRole("status")).toHaveTextContent(
      "All data was deleted."
    )
    expect(button("Seed demo data")).toHaveFocus()
  })

  test.each([
    ["Keep data", () => userEvent.click(button("Keep data"))],
    ["Escape", () => userEvent.keyboard("{Escape}")],
  ])("%s keeps everything and returns focus", async (_name, cancel) => {
    render(<KpiPage locale="en" />)
    await userEvent.click(button("Reset"))
    expect(button("Keep data")).toHaveFocus()

    await cancel()
    expect(
      screen.queryByRole("group", { name: "Delete all data in this browser?" })
    ).toBeNull()
    expect(kpis().confirmations).toBe(200)
    expect(button("Reset")).toHaveFocus()
  })
})
