import {
  MINUTES_FREED_PER_BOOKING,
  type Kpis,
  type Rate,
} from "@/features/kpi/computeKpis"
import type { Format } from "@/features/kpi/format"
import { translate, type Locale } from "@/i18n"
import { cn } from "@/lib/utils"

interface KpiTilesProps {
  kpis: Kpis
  format: Format
  locale: Locale
}

/** The outcome on top, the three rates that explain it below. One panel with hairlines, no card grid. */
export function KpiTiles({ kpis, format, locale }: KpiTilesProps) {
  const { answerRate, shortenedRate, revertRate, revertCauses } = kpis
  const rateText = ({ value }: Rate) =>
    value === null ? translate(locale, "kpi.noData") : format.percent(value)
  const fraction = ({ numerator, denominator }: Rate) => ({
    count: format.number(numerator),
    total: format.number(denominator),
  })

  return (
    <dl className="grid gap-px overflow-hidden rounded-xl border bg-line tabular-nums md:grid-cols-3">
      <Tile
        wide
        label={translate(locale, "kpi.minutes.label")}
        value={format.number(kpis.staffMinutesFreed)}
        definition={translate(
          locale,
          `kpi.minutes.definition.${format.plural(kpis.finallyShortened)}`,
          {
            count: format.number(kpis.finallyShortened),
            minutes: format.number(MINUTES_FREED_PER_BOOKING),
          }
        )}
      />
      <Tile
        label={translate(locale, "kpi.answer.label")}
        value={rateText(answerRate)}
        noValue={answerRate.value === null}
        definition={translate(
          locale,
          `kpi.answer.definition.${format.plural(answerRate.denominator)}`,
          fraction(answerRate)
        )}
      />
      <Tile
        label={translate(locale, "kpi.shortened.label")}
        value={rateText(shortenedRate)}
        noValue={shortenedRate.value === null}
        definition={translate(
          locale,
          `kpi.shortened.definition.${format.plural(shortenedRate.denominator)}`,
          fraction(shortenedRate)
        )}
      />
      <Tile
        label={translate(locale, "kpi.revert.label")}
        value={rateText(revertRate)}
        noValue={revertRate.value === null}
        definition={
          revertRate.value === null
            ? translate(locale, "kpi.revert.none")
            : translate(
                locale,
                `kpi.revert.definition.${format.plural(revertRate.denominator)}`,
                fraction(revertRate)
              )
        }
        detail={
          revertRate.numerator > 0
            ? translate(locale, "kpi.revert.causes", {
                keep60: format.number(revertCauses.keep60),
                answerChanged: format.number(revertCauses.answerChanged),
              })
            : undefined
        }
      />
    </dl>
  )
}

interface TileProps {
  label: string
  value: string
  definition: string
  detail?: string
  /** The value is a "no data" text rather than a number. */
  noValue?: boolean
  wide?: boolean
}

function Tile({
  label,
  value,
  definition,
  detail,
  noValue = false,
  wide = false,
}: TileProps) {
  return (
    <div
      className={cn(
        "bg-card p-4 md:p-6",
        wide && "md:col-span-3 md:grid md:grid-cols-3 md:gap-x-12"
      )}
    >
      <dt className={cn("font-semibold", wide && "md:col-start-1")}>{label}</dt>
      <dd
        className={cn(
          "mt-1 leading-9",
          noValue ? "text-text-2" : "text-[1.75rem] font-semibold",
          wide && "md:col-start-1"
        )}
      >
        {value}
      </dd>
      <dd
        className={cn(
          "mt-2 text-text-2",
          wide &&
            "md:col-span-2 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:self-center"
        )}
      >
        {definition}
      </dd>
      {detail && <dd className="mt-2 text-text-2">{detail}</dd>}
    </div>
  )
}
