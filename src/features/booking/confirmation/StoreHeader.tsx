import { LanguageToggle } from "@/features/locale/LanguageToggle"
import { useT } from "@/features/locale/useT"

export function StoreHeader() {
  const t = useT()

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
      <p className="flex items-center gap-3">
        <StoreMark />
        <span>
          <span className="block text-base/5 font-semibold">
            {t("store.name")}
          </span>
          <span className="block text-sm/5 text-text-3">
            {t("store.branch")}
          </span>
        </span>
      </p>
      <LanguageToggle />
    </header>
  )
}

/** The same ear outline as public/icon.svg, coloured with tokens. */
function StoreMark() {
  return (
    <svg viewBox="0 0 32 32" className="size-9 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="7" className="fill-primary" />
      <path
        d="M11 14a5 5 0 0 1 10 0c0 4-4 4.5-4 8a2.5 2.5 0 0 1-4.5 1.5"
        fill="none"
        strokeWidth="2.25"
        strokeLinecap="round"
        className="stroke-primary-foreground"
      />
    </svg>
  )
}
