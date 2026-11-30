import { de } from "@/i18n/de"
import { en } from "@/i18n/en"

export type MessageKey = keyof typeof en
export type Dictionary = Record<MessageKey, string>

export const LOCALES = ["en", "de"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "en"

/** Names of the {placeholders} in a message, so a missing parameter is a type error. */
type Placeholder<Message extends string> =
  Message extends `${string}{${infer Name}}${infer Rest}`
    ? Name | Placeholder<Rest>
    : never

type Params<Key extends MessageKey> = Record<
  Placeholder<(typeof en)[Key]>,
  string | number
>

type ParamArgs<Key extends MessageKey> = [
  Placeholder<(typeof en)[Key]>,
] extends [never]
  ? []
  : [params: Params<Key>]

export const dictionaries: Record<Locale, Dictionary> = { en, de }

export function parseLocale(value: string | null | undefined): Locale {
  return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE
}

export function translate<Key extends MessageKey>(
  locale: Locale,
  key: Key,
  ...args: ParamArgs<Key>
): string {
  const params: Record<string, string | number> = args[0] ?? {}
  return dictionaries[locale][key].replace(
    /\{(\w+)\}/g,
    (placeholder, name: string) => String(params[name] ?? placeholder)
  )
}
