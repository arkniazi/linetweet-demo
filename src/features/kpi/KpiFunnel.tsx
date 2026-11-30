import type { Kpis } from "@/features/kpi/computeKpis"
import type { Format } from "@/features/kpi/format"
import { translate, type Locale } from "@/i18n"

interface KpiFunnelProps {
  kpis: Kpis
  format: Format
  locale: Locale
}

/** Every value is text; the bars repeat it and are hidden from assistive technology. */
export function KpiFunnel({ kpis, format, locale }: KpiFunnelProps) {
  const steps = [
    { key: "viewed", count: kpis.confirmations },
    { key: "answered", count: kpis.answered },
    { key: "shortened", count: kpis.everShortened },
    { key: "kept", count: kpis.finallyShortened },
  ] as const

  return (
    <section aria-labelledby="kpi-funnel-heading" className="mt-12">
      <h2 id="kpi-funnel-heading" className="text-xl leading-7 font-semibold">
        {translate(locale, "kpi.funnel.heading")}
      </h2>
      <p className="mt-1 max-w-[70ch] text-text-2">
        {translate(locale, "kpi.funnel.caption")}
      </p>
      <ol className="mt-6 grid gap-4 tabular-nums">
        {steps.map(({ key, count }) => {
          const share =
            kpis.confirmations === 0 ? 0 : count / kpis.confirmations
          return (
            <li
              key={key}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 md:grid-cols-[14rem_7rem_1fr]"
            >
              <span>{translate(locale, `kpi.funnel.${key}`)}</span>
              <span className="text-right whitespace-nowrap">
                <span className="font-semibold">{format.number(count)}</span>{" "}
                <span className="text-text-2">({format.percent(share)})</span>
              </span>
              <span
                aria-hidden="true"
                className="col-span-full block h-4 rounded-r-sm bg-muted md:col-span-1"
              >
                {count > 0 && (
                  <span
                    className="block h-full rounded-r-sm bg-primary forced-colors:bg-[CanvasText]"
                    style={{ width: `${share * 100}%` }}
                  />
                )}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="mt-4 text-text-2 tabular-nums">
        {translate(locale, "kpi.funnel.skipped", {
          skipped: format.number(kpis.skipped),
        })}
      </p>
    </section>
  )
}
