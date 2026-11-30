import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { QueryClientProvider } from "@tanstack/react-query"

import { App } from "@/App"
import { applyMockMode, resetMockConfig, setMockConfig } from "@/api/mockConfig"
import { createQueryClient } from "@/lib/queryClient"
import { useLocaleStore } from "@/features/locale/localeStore"

function openAt(path: string) {
  window.history.replaceState(null, "", path)
  applyMockMode()
  render(
    <QueryClientProvider client={createQueryClient()}>
      <App />
    </QueryClientProvider>
  )
}

const title = () => screen.getByRole("heading", { level: 1 })

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn())
  useLocaleStore.setState({ locale: "en" })
  setMockConfig({ failureRate: 0, minLatencyMs: 0, maxLatencyMs: 0 })
})

afterEach(resetMockConfig)

const confirmed = () =>
  screen.findByRole("heading", { name: "Your appointment is confirmed." })

test("/ loads and shows the confirmation", async () => {
  openAt("/")
  expect(title()).toHaveAccessibleName("Your appointment")
  expect(await confirmed()).toBeInTheDocument()
  expect(screen.getByText("10:00–11:00")).toBeInTheDocument()
})

test("/kpi shows the KPI page", () => {
  openAt("/kpi")
  expect(title()).toHaveAccessibleName("Time freed by the optional questions")
})

test("an unknown path leads back to the appointment, and browser back works", async () => {
  openAt("/nope")
  expect(title()).toHaveAccessibleName("Page not found")
  expect(document.title).toBe("Page not found | Demo Hörakustik")

  await userEvent.click(
    screen.getByRole("link", { name: "Go to your appointment" })
  )
  expect(window.location.pathname).toBe("/")
  expect(await confirmed()).toHaveFocus()

  const popped = new Promise((resolve) =>
    window.addEventListener("popstate", resolve, { once: true })
  )
  await act(async () => {
    window.history.back()
    await popped
  })
  expect(title()).toHaveAccessibleName("Page not found")
})

test("a Ctrl click on an in-app link is left to the browser", () => {
  openAt("/nope")
  const link = screen.getByRole("link")
  const click = createEvent.click(link, { ctrlKey: true })
  let handledByApp: boolean | undefined
  // Runs after React's handler; jsdom must not try to navigate.
  window.addEventListener(
    "click",
    (event) => {
      handledByApp = event.defaultPrevented
      event.preventDefault()
    },
    { once: true }
  )
  fireEvent(link, click)

  expect(handledByApp).toBe(false)
  expect(title()).toHaveAccessibleName("Page not found")
})

test("a failed load can be reloaded", async () => {
  openAt("/?mock=load-fail")
  expect(await screen.findByRole("alert")).toBeInTheDocument()

  setMockConfig({ failureRate: 0 })
  await userEvent.click(screen.getByRole("button", { name: "Load again" }))
  expect(await confirmed()).toHaveFocus()
})

test("a slow load stays in the loading state", () => {
  openAt("/?mock=slow")
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading your appointment"
  )
})
