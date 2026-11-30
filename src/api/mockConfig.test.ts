import { afterEach, expect, test } from "vitest"

import {
  applyMockMode,
  getMockConfig,
  parseMockMode,
  resetMockConfig,
  setMockConfig,
} from "@/api/mockConfig"

afterEach(resetMockConfig)

test("defaults to real-life latency and occasional failure", () => {
  expect(getMockConfig()).toEqual({
    failureRate: 0.05,
    failOn: ["GET", "PATCH"],
    minLatencyMs: 300,
    maxLatencyMs: 600,
    random: Math.random,
  })
})

test("merges changes and resets them", () => {
  const defaults = getMockConfig()
  setMockConfig({ failureRate: 1 })
  expect(getMockConfig()).toEqual({ ...defaults, failureRate: 1 })

  resetMockConfig()
  expect(getMockConfig()).toEqual(defaults)
})

test.each([
  ["?mock=ok", { failureRate: 0 }],
  ["?lang=de&mock=fail", { failureRate: 1, failOn: ["PATCH"] }],
  ["?mock=load-fail", { failureRate: 1, failOn: ["GET"] }],
  ["?mock=slow", { failureRate: 0, minLatencyMs: 6000, maxLatencyMs: 8000 }],
  ["", {}],
  ["?mock=nonsense", {}],
])("parses %j", (search, expected) => {
  expect(parseMockMode(search)).toEqual(expected)
})

test("applies the mode from the URL", () => {
  applyMockMode("?mock=ok")
  expect(getMockConfig().failureRate).toBe(0)
})
