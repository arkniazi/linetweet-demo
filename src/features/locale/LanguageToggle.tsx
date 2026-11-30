import { Button } from "@/components/ui/button"
import { useLocaleStore } from "@/features/locale/localeStore"
import { useT } from "@/features/locale/useT"
import { LOCALES, type Locale } from "@/i18n"

// In the language itself, so people find theirs whatever the page is set to.
const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
}

export function LanguageToggle() {
  const t = useT()
  const current = useLocaleStore((state) => state.locale)
  const setLocale = useLocaleStore((state) => state.setLocale)

  return (
    <div role="group" aria-label={t("language.label")} className="flex gap-1">
      {LOCALES.map((locale) => (
        <Button
          key={locale}
          variant="ghost"
          lang={locale}
          aria-pressed={locale === current}
          onClick={() => setLocale(locale)}
          className="px-3 text-text-2 aria-pressed:border-primary aria-pressed:bg-accent-tint aria-pressed:text-primary"
        >
          {LANGUAGE_NAMES[locale]}
        </Button>
      ))}
    </div>
  )
}
