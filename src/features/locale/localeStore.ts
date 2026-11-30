import { create } from "zustand"

import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n"

const STORAGE_KEY = "locale"
const QUERY_PARAM = "lang"

// Not parseLocale: an unknown value has to fall through to the next source, not become EN.
function asLocale(value: string | null): Locale | undefined {
  return LOCALES.find((locale) => locale === value)
}

// Even reading the localStorage property can throw when site data is blocked.
function readStored(): Locale | undefined {
  try {
    return asLocale(localStorage.getItem(STORAGE_KEY))
  } catch {
    return undefined
  }
}

function writeStored(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // The choice still applies to this visit.
  }
}

/** A link with ?lang= outranks storage, so it has to follow the toggle or a reload would undo the choice. */
function updateQueryParam(locale: Locale) {
  const url = new URL(window.location.href)
  if (!url.searchParams.has(QUERY_PARAM)) return
  url.searchParams.set(QUERY_PARAM, locale)
  window.history.replaceState(window.history.state, "", url)
}

export function readInitialLocale(): Locale {
  const fromQuery = new URLSearchParams(window.location.search).get(QUERY_PARAM)
  const linked = asLocale(fromQuery)
  // Remembered, because in-app links drop the query.
  if (linked) writeStored(linked)
  return linked ?? readStored() ?? DEFAULT_LOCALE
}

interface LocaleState {
  locale: Locale
  setLocale: (locale: Locale) => void
}

export const useLocaleStore = create<LocaleState>()((set) => ({
  locale: readInitialLocale(),
  setLocale: (locale) => {
    writeStored(locale)
    updateQueryParam(locale)
    set({ locale })
  },
}))

function applyToDocument({ locale }: LocaleState) {
  document.documentElement.lang = locale
}

// At module load, so the first paint already has the right language.
applyToDocument(useLocaleStore.getState())
useLocaleStore.subscribe(applyToDocument)
