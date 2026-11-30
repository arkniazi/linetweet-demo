import { useCallback } from "react"

import { useLocaleStore } from "@/features/locale/localeStore"
import { translate, type Locale, type MessageKey } from "@/i18n"

/** What `translate` takes after the locale, so keys and their parameters stay checked here too. */
type MessageArgs<Key extends MessageKey> = typeof translate<Key> extends (
  locale: Locale,
  ...message: infer Message
) => string
  ? Message
  : never

export function useLocale() {
  return useLocaleStore((state) => state.locale)
}

/** `t("duration.keep60")`, `t("summary.timeValue", { range })`. Wrong keys or parameters are type errors. */
export function useT() {
  const locale = useLocale()
  return useCallback(
    <Key extends MessageKey>(...message: MessageArgs<Key>) =>
      translate<Key>(locale, ...message),
    [locale]
  )
}
