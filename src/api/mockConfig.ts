export type MockMethod = "GET" | "PATCH"

export interface MockConfig {
  /** Share of requests that fail, from 0 (never) to 1 (always). */
  failureRate: number
  /** Methods the failure rate applies to. The others always succeed. */
  failOn: readonly MockMethod[]
  minLatencyMs: number
  maxLatencyMs: number
  random: () => number
}

const DEFAULT_CONFIG: MockConfig = {
  failureRate: 0.05,
  failOn: ["GET", "PATCH"],
  minLatencyMs: 300,
  maxLatencyMs: 600,
  random: Math.random,
}

let config = DEFAULT_CONFIG

export function getMockConfig(): MockConfig {
  return config
}

export function setMockConfig(changes: Partial<MockConfig>): void {
  config = { ...config, ...changes }
}

export function resetMockConfig(): void {
  config = DEFAULT_CONFIG
}

/** Reads `?mock=` from a URL search string, so every state can be shown on demand. */
export function parseMockMode(search: string): Partial<MockConfig> {
  switch (new URLSearchParams(search).get("mock")) {
    case "ok":
      return { failureRate: 0 }
    case "fail":
      return { failureRate: 1, failOn: ["PATCH"] }
    case "load-fail":
      return { failureRate: 1, failOn: ["GET"] }
    case "slow":
      return { failureRate: 0, minLatencyMs: 3000, maxLatencyMs: 5000 }
    default:
      return {}
  }
}

/** Called once at startup. */
export function applyMockMode(search = window.location.search): void {
  setMockConfig(parseMockMode(search))
}
