import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"

import { App } from "@/App"
import { useLocaleStore } from "@/features/locale/localeStore"

function openAt(path: string) {
  window.history.replaceState(null, "", path)
  render(<App />)
}

const title = () => screen.getByRole("heading", { level: 1 })

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn())
  useLocaleStore.setState({ locale: "en" })
})

test("/ shows the confirmation", () => {
  openAt("/")
  expect(title()).toHaveAccessibleName("Your appointment is confirmed.")
})

test("/kpi shows the KPI page", () => {
  openAt("/kpi")
  expect(title()).toHaveAccessibleName("KPI")
})

test("an unknown path leads back to the appointment, and browser back works", async () => {
  openAt("/nope")
  expect(title()).toHaveAccessibleName("Page not found")
  expect(document.title).toBe("Page not found | Demo Hörakustik")

  await userEvent.click(
    screen.getByRole("link", { name: "Go to your appointment" })
  )
  expect(window.location.pathname).toBe("/")
  expect(title()).toHaveAccessibleName("Your appointment is confirmed.")
  expect(title()).toHaveFocus()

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
  expect(screen.getByRole("alert")).toBeInTheDocument()
  await userEvent.click(screen.getByRole("button", { name: "Load again" }))
  expect(title()).toHaveAccessibleName("Your appointment is confirmed.")
})

test("a slow load stays in the loading state", () => {
  openAt("/?mock=slow")
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading your appointment"
  )
})
