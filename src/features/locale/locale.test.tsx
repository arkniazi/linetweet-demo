import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { LanguageToggle } from "@/features/locale/LanguageToggle"
import {
  readInitialLocale,
  useLocaleStore,
} from "@/features/locale/localeStore"
import { useDocumentTitle } from "@/features/locale/useDocumentTitle"
import { useT } from "@/features/locale/useT"

function Page() {
  const t = useT()
  useDocumentTitle(t("summary.heading"))
  return (
    <>
      <LanguageToggle />
      <p>{t("summary.durationValue", { minutes: 60 })}</p>
    </>
  )
}

beforeEach(() => useLocaleStore.setState({ locale: "en" }))
afterEach(() => window.history.replaceState(null, "", "/"))

describe("initial locale", () => {
  test.each([
    ["/?lang=de", "en", "de"],
    ["/?lang=en", "de", "en"],
    ["/?lang=fr", "de", "de"],
    ["/", "de", "de"],
    ["/", "fr", "en"],
    ["/", null, "en"],
  ])("%s with %s stored is %s", (path, stored, expected) => {
    window.history.replaceState(null, "", path)
    if (stored) localStorage.setItem("locale", stored)
    expect(readInitialLocale()).toBe(expected)
  })

  test("is English when storage cannot be read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    expect(readInitialLocale()).toBe("en")
  })
})

describe("LanguageToggle", () => {
  test("switches text, html lang and tab title, and remembers the choice", async () => {
    render(<Page />)
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument()
    expect(document.title).toBe("Your appointment | Demo Hörakustik")

    await userEvent.click(screen.getByRole("button", { name: "Deutsch" }))

    expect(screen.getByText("60 Minuten")).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute("lang", "de")
    expect(document.title).toBe("Ihr Termin | Demo Hörakustik")
    expect(readInitialLocale()).toBe("de")
  })

  test("names each language in that language and marks the current one", () => {
    render(<Page />)
    const english = screen.getByRole("button", { name: "English" })
    const german = screen.getByRole("button", { name: "Deutsch" })

    expect(english).toHaveAttribute("lang", "en")
    expect(english).toHaveAttribute("aria-pressed", "true")
    expect(german).toHaveAttribute("lang", "de")
    expect(german).toHaveAttribute("aria-pressed", "false")
  })

  test("works by keyboard and keeps focus", async () => {
    render(<Page />)
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.keyboard("{Enter}")

    const german = screen.getByRole("button", { name: "Deutsch" })
    expect(german).toHaveFocus()
    expect(german).toHaveAttribute("aria-pressed", "true")
  })

  test("updates ?lang= so a reload keeps the choice, and leaves other parameters", async () => {
    window.history.replaceState(null, "", "/?lang=en&mock=slow")
    render(<Page />)
    await userEvent.click(screen.getByRole("button", { name: "Deutsch" }))
    expect(window.location.search).toBe("?lang=de&mock=slow")
  })

  test("still switches when storage cannot be written", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    render(<Page />)
    await userEvent.click(screen.getByRole("button", { name: "Deutsch" }))
    expect(screen.getByText("60 Minuten")).toBeInTheDocument()
  })
})
