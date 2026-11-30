import { describe, expect, test } from "vitest"

import { dictionaries, parseLocale, translate, type MessageKey } from "@/i18n"

const keys = Object.keys(dictionaries.en) as MessageKey[]
const placeholders = (message: string) =>
  [...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()

describe("dictionaries", () => {
  test("have the same keys", () => {
    expect(Object.keys(dictionaries.de).sort()).toEqual([...keys].sort())
  })

  test.each(keys)(
    "%s is filled and keeps its placeholders in German",
    (key) => {
      expect(dictionaries.de[key].trim()).not.toBe("")
      expect(placeholders(dictionaries.de[key])).toEqual(
        placeholders(dictionaries.en[key])
      )
    }
  )

  test("contain no em dashes", () => {
    const all = Object.values(dictionaries).flatMap((d) => Object.values(d))
    expect(all.filter((message) => message.includes("—"))).toEqual([])
  })
})

describe("translate", () => {
  test("fills placeholders in both languages", () => {
    const params = { range: "10:00–10:30" }
    expect(translate("en", "duration.shortened", params)).toBe(
      "Good news: your appointment now takes 30 minutes, 10:00–10:30."
    )
    expect(translate("de", "duration.shortened", params)).toBe(
      "Gute Nachricht: Ihr Termin dauert jetzt 30 Minuten, 10:00–10:30 Uhr."
    )
  })
})

describe("parseLocale", () => {
  test.each([
    ["de", "de"],
    ["en", "en"],
    ["fr", "en"],
    ["", "en"],
    [null, "en"],
    [undefined, "en"],
  ])("%s becomes %s", (value, expected) => {
    expect(parseLocale(value)).toBe(expected)
  })
})
