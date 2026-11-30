import { useRef, type ReactNode } from "react"
import { Calendar, CircleAlert, CircleCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BookingSummary } from "@/features/booking/confirmation/BookingSummary"
import { StoreHeader } from "@/features/booking/confirmation/StoreHeader"
import type { Booking } from "@/features/booking/schemas"
import { useDocumentTitle } from "@/features/locale/useDocumentTitle"
import { useT } from "@/features/locale/useT"

type ConfirmationPageProps = {
  onReload: () => void
  /** Shown below the summary once the booking is there. */
  children?: ReactNode
} & (
  | { status: "ready"; booking: Booking }
  | { status: "loading" | "error"; booking?: undefined }
)

export function ConfirmationPage({
  status,
  booking,
  onReload,
  children,
}: ConfirmationPageProps) {
  const t = useT()
  const titleRef = useRef<HTMLHeadingElement>(null)
  useDocumentTitle(t("summary.heading"))

  function reload() {
    // The button disappears while loading; without this, keyboard focus would go with it.
    titleRef.current?.focus()
    onReload()
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-12">
      <StoreHeader />
      <main className="flex flex-col gap-6 pt-4">
        {/* A live region, so the change from loading to confirmed is heard without a second copy of the title. */}
        <div role="status" className="flex items-start gap-3">
          {status === "ready" ? (
            <CircleCheck aria-hidden className="mt-1 size-7 shrink-0 text-ok" />
          ) : (
            <Calendar
              aria-hidden
              className="mt-1 size-7 shrink-0 text-text-3"
            />
          )}
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="grid text-[1.75rem]/9 font-semibold outline-none *:col-start-1 *:row-start-1"
          >
            <span>
              {status === "ready"
                ? t("confirmation.title")
                : t("summary.heading")}
            </span>
            {status === "loading" && (
              // Reserves the lines the final title needs, whatever the width or language.
              <span aria-hidden className="invisible">
                {t("confirmation.title")}
              </span>
            )}
          </h1>
          {status === "loading" && (
            <span className="sr-only">{t("confirmation.loading")}</span>
          )}
        </div>

        {status === "error" ? (
          <LoadError onReload={reload} />
        ) : (
          <BookingSummary booking={booking} />
        )}
        {status === "ready" && children}
      </main>
    </div>
  )
}

function LoadError({ onReload }: { onReload: () => void }) {
  const t = useT()

  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-4 sm:p-6">
      <p role="alert" className="flex gap-3">
        <CircleAlert
          aria-hidden
          className="mt-0.5 size-5 shrink-0 text-danger"
        />
        {t("confirmation.loadError")}
      </p>
      <Button onClick={onReload}>{t("confirmation.reload")}</Button>
    </div>
  )
}
