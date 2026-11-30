import { act, renderHook } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

import { navigate, usePathname } from "@/lib/usePathname"

const scrollTo = vi.fn()

beforeEach(() => {
  scrollTo.mockReset()
  vi.stubGlobal("scrollTo", scrollTo)
  window.history.replaceState(null, "", "/")
})

test("follows navigate()", () => {
  const { result } = renderHook(() => usePathname())
  expect(result.current).toBe("/")

  act(() => navigate("/kpi?mock=1"))

  expect(result.current).toBe("/kpi")
  expect(scrollTo).toHaveBeenCalledWith(0, 0)
})

test("follows the browser's back button", async () => {
  const { result } = renderHook(() => usePathname())
  act(() => navigate("/kpi"))

  const popped = new Promise((resolve) =>
    window.addEventListener("popstate", resolve, { once: true })
  )
  await act(async () => {
    window.history.back()
    await popped
  })

  expect(result.current).toBe("/")
})

test.each([
  ["/kpi/", "/kpi"],
  ["/", "/"],
])("%s is read as %s", (path, expected) => {
  window.history.replaceState(null, "", path)
  const { result } = renderHook(() => usePathname())
  expect(result.current).toBe(expected)
})
