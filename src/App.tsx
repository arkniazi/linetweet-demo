import { useEffect, useRef } from "react"

import { buttonVariants } from "@/components/ui/button"
import { ConfirmationPage } from "@/features/booking/confirmation/ConfirmationPage"
import { BookingQuestions } from "@/features/booking/questions/BookingQuestions"
import { StoreHeader } from "@/features/booking/confirmation/StoreHeader"
import { useBooking } from "@/features/booking/useBooking"
import { useDocumentTitle } from "@/features/locale/useDocumentTitle"
import { useLocale, useT } from "@/features/locale/useT"
import { KpiPage } from "@/features/kpi/KpiPage"
import { linkProps, usePathname } from "@/lib/usePathname"

export function App() {
  const pathname = usePathname()
  const focusedPath = useRef(pathname)

  // After an in-app navigation, keyboard and screen reader users start at the new page's title.
  useEffect(() => {
    if (focusedPath.current === pathname) return
    focusedPath.current = pathname
    const title = document.querySelector("h1")
    title?.setAttribute("tabindex", "-1")
    title?.focus({ preventScroll: true })
  }, [pathname])

  return <Route pathname={pathname} />
}

function Route({ pathname }: { pathname: string }) {
  switch (pathname) {
    case "/":
      return <ConfirmationRoute />
    case "/kpi":
      return <KpiRoute />
    default:
      return <NotFoundPage />
  }
}

// There is one demo booking. A real page would take the id from a signed link.
const BOOKING_ID = "demo"

function ConfirmationRoute() {
  const query = useBooking(BOOKING_ID)
  const onReload = () => void query.refetch()

  if (query.data) {
    return (
      <ConfirmationPage status="ready" booking={query.data} onReload={onReload}>
        <BookingQuestions booking={query.data} />
      </ConfirmationPage>
    )
  }
  return (
    <ConfirmationPage
      status={query.isFetching ? "loading" : "error"}
      onReload={onReload}
    />
  )
}

function KpiRoute() {
  const t = useT()
  useDocumentTitle(t("kpi.title"))

  return <KpiPage locale={useLocale()} />
}

function NotFoundPage() {
  const t = useT()
  useDocumentTitle(t("notFound.title"))

  return (
    <div className="mx-auto max-w-xl px-4 pb-12">
      <StoreHeader />
      <main className="flex flex-col items-start gap-4 pt-4">
        <h1 className="text-[1.75rem]/9 font-semibold">
          {t("notFound.title")}
        </h1>
        <p className="text-text-2">{t("notFound.body")}</p>
        <a {...linkProps("/")} className={buttonVariants()}>
          {t("notFound.home")}
        </a>
      </main>
    </div>
  )
}
