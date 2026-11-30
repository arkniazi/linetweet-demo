import type { ReactNode } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { ChangingValue } from "@/features/booking/confirmation/ChangingValue"
import type { Booking } from "@/features/booking/schemas"
import { useLocale, useT } from "@/features/locale/useT"
import { formatDate, formatTimeRange } from "@/lib/formatBooking"
import { cn } from "@/lib/utils"

/** Without a booking the same layout shows its labels and placeholder bars, so nothing moves when data arrives. */
export function BookingSummary({ booking }: { booking?: Booking }) {
  const t = useT()
  const locale = useLocale()
  const minutes = booking?.durationMinutes

  return (
    <section
      aria-labelledby="summary-heading"
      aria-busy={!booking}
      className="rounded-xl border bg-card p-4 sm:p-6"
    >
      <h2 id="summary-heading" className="sr-only">
        {t("summary.heading")}
      </h2>
      {/* The placeholders say nothing; the page announces that it is loading. */}
      <dl
        aria-hidden={booking ? undefined : true}
        className="grid grid-cols-[3fr_2fr] gap-x-4"
      >
        <KeyFact label={t("summary.date")} className="col-span-2">
          {booking ? (
            <time dateTime={booking.startsAt}>
              {formatDate(booking.startsAt, locale)}
            </time>
          ) : (
            <Bar className="w-60" />
          )}
        </KeyFact>
        <KeyFact label={t("summary.time")} className="mt-4">
          {booking ? (
            <ChangingValue value={booking.durationMinutes}>
              {t("summary.timeValue", {
                range: formatTimeRange(
                  booking.startsAt,
                  booking.durationMinutes
                ),
              })}
            </ChangingValue>
          ) : (
            <Bar className="w-32" />
          )}
        </KeyFact>
        <KeyFact label={t("summary.duration")} className="mt-4">
          {minutes ? (
            <ChangingValue value={minutes}>
              {t("summary.durationValue", { minutes })}
            </ChangingValue>
          ) : (
            <Bar className="w-28" />
          )}
        </KeyFact>
        <KeyFact label={t("summary.address")} className="col-span-2 mt-4">
          {booking ? (
            <address className="not-italic">
              <span className="block">{booking.store.street}</span>
              <span className="block">{booking.store.city}</span>
            </address>
          ) : (
            <>
              <Bar className="w-40" />
              <Bar className="w-32" />
            </>
          )}
        </KeyFact>

        <Detail label={t("summary.service")} className="mt-6 border-t pt-4">
          {booking ? t("summary.serviceName") : <Bar className="w-24" />}
        </Detail>
        <Detail label={t("summary.staff")} className="mt-2">
          {booking?.staffName ?? <Bar className="w-24" />}
        </Detail>
        <Detail label={t("summary.reference")} className="mt-2">
          {booking ? (
            <span className="tabular-nums">{booking.reference}</span>
          ) : (
            <Bar className="w-20" />
          )}
        </Detail>
      </dl>
    </section>
  )
}

interface FactProps {
  label: string
  className?: string
  children: ReactNode
}

/** When and where: large, label above. */
function KeyFact({ label, className, children }: FactProps) {
  return (
    <div className={className}>
      <dt className="text-text-3">{label}</dt>
      <dd className="text-xl/7 font-semibold wrap-anywhere">{children}</dd>
    </div>
  )
}

/** Everything else: body size, label beside. */
function Detail({ label, className, children }: FactProps) {
  return (
    <div className={cn("col-span-2 grid grid-cols-subgrid", className)}>
      <dt className="text-text-3">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  )
}

/** A still bar, one text line high: nothing animates on load. */
function Bar({ className }: { className: string }) {
  return (
    <span className="flex h-[1lh] items-center">
      <Skeleton className={cn("h-4 max-w-full animate-none", className)} />
    </span>
  )
}
