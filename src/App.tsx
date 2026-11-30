import { useEffect, useRef, useState } from "react"

import { buttonVariants } from "@/components/ui/button"
import { ConfirmationPage } from "@/features/booking/confirmation/ConfirmationPage"
import { StoreHeader } from "@/features/booking/confirmation/StoreHeader"
import { useDocumentTitle } from "@/features/locale/useDocumentTitle"
import { useT } from "@/features/locale/useT"
import { linkProps, usePathname } from "@/lib/usePathname"
import { bookingFixture } from "@/test/fixtures"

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
      return <KpiRoutePlaceholder />
    default:
      return <NotFoundPage />
  }
}

// MAINTAINER: temporary wiring. Replace the fixture and ?mock= with useBooking, and pass the questions card as children.
function ConfirmationRoute() {
  const mock = new URLSearchParams(window.location.search).get("mock")
  const [reloaded, setReloaded] = useState(false)
  const onReload = () => setReloaded(true)

  if (mock === "slow") {
    return <ConfirmationPage status="loading" onReload={onReload} />
  }
  if (mock === "load-fail" && !reloaded) {
    return <ConfirmationPage status="error" onReload={onReload} />
  }
  return (
    <ConfirmationPage
      status="ready"
      booking={bookingFixture}
      onReload={onReload}
    />
  )
}

function KpiRoutePlaceholder() {
  useDocumentTitle("KPI")

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-[1.75rem]/9 font-semibold">KPI</h1>
    </main>
  )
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
