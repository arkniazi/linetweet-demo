import { render, screen } from "@testing-library/react"
import { expect, test } from "vitest"

import { App } from "@/App"

test("renders the store name as the page title", () => {
  render(<App />)
  expect(
    screen.getByRole("heading", { level: 1, name: "Demo Hörakustik" })
  ).toBeInTheDocument()
})
