import { renderHook } from "@testing-library/react"
import { beforeEach, expect, test } from "vitest"

import { useLocaleStore } from "@/features/locale/localeStore"
import { useT } from "@/features/locale/useT"

beforeEach(() => useLocaleStore.setState({ locale: "de" }))

test("translates into the current language", () => {
  const { result } = renderHook(() => useT())
  const t = result.current
  expect(t("summary.heading")).toBe("Ihr Termin")
  expect(t("summary.timeValue", { range: "10:00–11:00" })).toBe(
    "10:00–11:00 Uhr"
  )
})

// Checked by tsc: an unused @ts-expect-error fails the typecheck.
test("rejects wrong keys and parameters at compile time", () => {
  const { result } = renderHook(() => useT())
  const t = result.current
  const calls = [
    // @ts-expect-error unknown key
    () => t("summary.unknown"),
    // @ts-expect-error missing parameter
    () => t("summary.timeValue"),
    // @ts-expect-error wrong parameter
    () => t("summary.timeValue", { minutes: 60 }),
    // @ts-expect-error parameter the message does not have
    () => t("summary.heading", { minutes: 60 }),
  ]
  expect(calls).toHaveLength(4)
})
