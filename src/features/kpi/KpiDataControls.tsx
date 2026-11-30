import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  resetAnalytics,
  seedDemoSessions,
  useAnalyticsStore,
} from "@/features/analytics/store"
import { computeKpis, type Kpis } from "@/features/kpi/computeKpis"
import type { Format } from "@/features/kpi/format"
import { translate, type Locale } from "@/i18n"

interface KpiDataControlsProps {
  kpis: Kpis
  hasEvents: boolean
  format: Format
  locale: Locale
}

type Outcome = { type: "seeded"; confirmations: number } | { type: "reset" }

export function KpiDataControls({
  kpis,
  hasEvents,
  format,
  locale,
}: KpiDataControlsProps) {
  const [confirming, setConfirming] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const seedButton = useRef<HTMLButtonElement>(null)
  const resetButton = useRef<HTMLButtonElement>(null)
  // Another tab may delete the data while the question is open.
  const asking = confirming && hasEvents

  function seed() {
    seedDemoSessions()
    setConfirming(false)
    setOutcome({
      type: "seeded",
      confirmations: computeKpis(useAnalyticsStore.getState().events)
        .confirmations,
    })
  }

  function cancel() {
    setConfirming(false)
    resetButton.current?.focus()
  }

  function reset() {
    resetAnalytics()
    setConfirming(false)
    setOutcome({ type: "reset" })
    // The reset button goes away with the data.
    seedButton.current?.focus()
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button ref={seedButton} onClick={seed}>
          {translate(locale, "kpi.seed")}
        </Button>
        {hasEvents && (
          <Button
            ref={resetButton}
            variant="outline"
            aria-expanded={asking}
            onClick={() => {
              setOutcome(null)
              setConfirming(!asking)
            }}
          >
            {translate(locale, "kpi.reset")}
          </Button>
        )}
        <p role="status" className="text-text-2 tabular-nums">
          {outcome?.type === "seeded" &&
            translate(locale, "kpi.seeded", {
              count: format.number(outcome.confirmations),
            })}
          {outcome?.type === "reset" && translate(locale, "kpi.reset.done")}
        </p>
      </div>

      {asking && (
        <div
          role="group"
          aria-labelledby="kpi-reset-question"
          aria-describedby="kpi-reset-detail"
          className="mt-4 rounded-xl border bg-card p-4"
          onKeyDown={(event) => {
            if (event.key === "Escape") cancel()
          }}
        >
          <p id="kpi-reset-question" className="font-semibold">
            {translate(locale, "kpi.reset.question")}
          </p>
          <p id="kpi-reset-detail" className="mt-1 text-text-2 tabular-nums">
            {translate(locale, "kpi.reset.detail", {
              live: format.number(kpis.bySource.live),
              demo: format.number(kpis.bySource.demo),
            })}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {/* Focus lands on the safe choice. */}
            <Button autoFocus variant="outline" onClick={cancel}>
              {translate(locale, "kpi.reset.cancel")}
            </Button>
            <Button variant="destructive" onClick={reset}>
              {translate(locale, "kpi.reset.confirm")}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
