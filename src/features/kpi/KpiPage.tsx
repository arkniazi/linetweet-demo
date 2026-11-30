import { ArrowLeft, Info, LockKeyhole } from "lucide-react"
import { useMemo } from "react"

import { useAnalyticsStore } from "@/features/analytics/store"
import { computeKpis } from "@/features/kpi/computeKpis"
import { createFormat } from "@/features/kpi/format"
import { KpiDataControls } from "@/features/kpi/KpiDataControls"
import { KpiFunnel } from "@/features/kpi/KpiFunnel"
import { KpiTiles } from "@/features/kpi/KpiTiles"
import { translate, type Locale } from "@/i18n"

interface KpiPageProps {
  locale: Locale
  /** Link to the confirmation page. */
  confirmationHref?: string
}

export function KpiPage({ locale, confirmationHref = "/" }: KpiPageProps) {
  const events = useAnalyticsStore((state) => state.events)
  const kpis = useMemo(() => computeKpis(events), [events])
  const format = useMemo(() => createFormat(locale), [locale])
  const { confirmations, bySource, period } = kpis

  return (
    <div className="mx-auto max-w-5xl px-4 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b py-3">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold">
            {translate(locale, "kpi.store")}
          </span>
          <span className="inline-flex items-center gap-2 rounded-md border px-2 py-1">
            <LockKeyhole aria-hidden="true" className="size-4 shrink-0" />
            {translate(locale, "kpi.internal")}
          </span>
        </p>
        <a
          href={confirmationHref}
          className="inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-primary underline-offset-4 hover:text-primary-hover hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-5 shrink-0" />
          {translate(locale, "kpi.back")}
        </a>
      </header>

      <main className="pt-8">
        <h1 className="text-[1.75rem] leading-9 font-semibold">
          {translate(locale, "kpi.title")}
        </h1>
        <p className="mt-2 max-w-[70ch] text-text-2">
          {translate(locale, "kpi.intro")}
        </p>

        <KpiDataControls
          kpis={kpis}
          hasEvents={events.length > 0}
          format={format}
          locale={locale}
        />

        {bySource.demo > 0 && (
          <p className="mt-6 flex gap-3 rounded-xl bg-accent-tint p-4 tabular-nums">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
            {translate(locale, "kpi.demoNotice", {
              demo: format.number(bySource.demo),
              total: format.number(confirmations),
            })}
          </p>
        )}

        {period === null ? (
          <section className="mt-6 rounded-xl border bg-card p-6">
            <h2 className="text-xl leading-7 font-semibold">
              {translate(locale, "kpi.empty.title")}
            </h2>
            <p className="mt-2 max-w-[70ch] text-text-2">
              {translate(locale, "kpi.empty.body")}
            </p>
          </section>
        ) : (
          <>
            <section aria-labelledby="kpi-results-heading" className="mt-8">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2
                  id="kpi-results-heading"
                  className="text-xl leading-7 font-semibold"
                >
                  {translate(locale, "kpi.metrics.heading")}
                </h2>
                <p className="text-text-2 tabular-nums">
                  {translate(locale, "kpi.period", {
                    range: format.dateRange(period.from, period.to),
                  })}
                </p>
              </div>
              <KpiTiles kpis={kpis} format={format} locale={locale} />
            </section>
            <KpiFunnel kpis={kpis} format={format} locale={locale} />
          </>
        )}
      </main>
    </div>
  )
}
