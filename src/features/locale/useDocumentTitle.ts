import { useEffect } from "react"

import { useT } from "@/features/locale/useT"

/** Titles the tab "<page> | <store>" in the current language. */
export function useDocumentTitle(page: string) {
  const t = useT()
  const storeName = t("store.name")

  useEffect(() => {
    document.title = `${page} | ${storeName}`
    return () => {
      document.title = storeName
    }
  }, [page, storeName])
}
