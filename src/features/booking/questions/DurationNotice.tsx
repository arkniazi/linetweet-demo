import {
  CircleAlert,
  CircleCheck,
  Clock,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react"
import { useLayoutEffect, useRef, useState, type Ref } from "react"

import { Button } from "@/components/ui/button"
import type { DurationNoticeKind } from "@/features/booking/questions/durationState"
import { useSteadyFlag } from "@/features/booking/questions/useSteadyFlag"
import { translate, type Locale } from "@/i18n"
import { cn } from "@/lib/utils"

export type SaveState = "idle" | "saving" | "error"

export type DurationNoticeProps = {
  locale: Locale
  notice: DurationNoticeKind | null
  /** Already formatted, for example "10:00–10:30". */
  timeRange: string
  saveState: SaveState
  onKeep60: () => void
  onRetry: () => void
  ref?: Ref<HTMLDivElement>
}

const LOOKS = {
  shortened: {
    message: "duration.shortened",
    Icon: CircleCheck,
    panel: "bg-ok-tint",
    icon: "text-ok",
  },
  kept60: {
    message: "duration.kept60",
    Icon: Clock,
    panel: "bg-accent-tint",
    icon: "text-primary",
  },
  backTo60: {
    message: "duration.backTo60",
    Icon: Clock,
    panel: "bg-warn-tint",
    icon: "text-warn",
  },
  error: {
    message: "duration.saveError",
    Icon: CircleAlert,
    panel: "bg-danger-tint",
    icon: "text-danger",
  },
} as const satisfies Record<
  DurationNoticeKind | "error",
  { message: string; Icon: LucideIcon; panel: string; icon: string }
>

/**
 * Says what happened to the appointment, one message at a time.
 *
 * It ends the card and, after a change, sticks to the bottom of the screen: whichever
 * question was answered, the result is visible without moving the options.
 */
export function DurationNotice({
  locale,
  notice,
  timeRange,
  saveState,
  onKeep60,
  onRetry,
  ref,
}: DurationNoticeProps) {
  // After an error the parent has rolled back, so an older message would compete with it.
  const kind = saveState === "error" ? "error" : notice
  const look = kind && LOOKS[kind]

  // A message that was there on load neither animates nor floats.
  const [firstKind] = useState(kind)
  const [hasChanged, setHasChanged] = useState(false)
  if (!hasChanged && kind !== firstKind) setHasChanged(true)

  const isSavingSlowly = useSteadyFlag(saveState === "saving")
  const showSaving = isSavingSlowly && saveState !== "error"
  const isFloating = (hasChanged && kind !== null) || showSaving
  const entrance = hasChanged && "animate-in duration-200 ease-out fade-in"

  // A focused button can disappear, by its own click or by a rollback. Focus then moves to
  // the group around the message, not to the message, which is already announced.
  const groupRef = useRef<HTMLDivElement>(null)
  const focusedButton = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (focusedButton.current?.isConnected === false) {
      focusedButton.current = null
      groupRef.current?.focus({ preventScroll: true })
    }
  })

  return (
    <div
      ref={ref}
      // "-content" marks a floating layer for the design check: it may cover what it scrolls over.
      data-slot="duration-notice-content"
      className={cn(
        "-mx-4 rounded-b-xl bg-card px-4 sm:-mx-6 sm:px-6",
        look && "border-t pt-3",
        // On low screens (landscape, high zoom) it would cover too much, so it stays in the flow.
        isFloating && "bottom-0 z-10 [@media(min-height:36rem)]:sticky"
      )}
    >
      <div
        ref={groupRef}
        tabIndex={-1}
        {...(kind && {
          role: "group",
          "aria-label": translate(locale, "duration.label"),
        })}
        onFocus={({ target }) => {
          focusedButton.current =
            target instanceof HTMLButtonElement ? target : null
        }}
        onBlur={() => {
          focusedButton.current = null
        }}
        className={cn(
          "grid rounded-md transition-colors duration-150 ease-out",
          look ? ["gap-3 p-3 sm:p-4", look.panel] : "outline-none"
        )}
      >
        {/* Never unmounts, otherwise its first message would not be announced. */}
        <div role="status" aria-atomic="true">
          {look && (
            <p key={kind} className={cn("flex gap-2", entrance)}>
              <look.Icon
                aria-hidden="true"
                className={cn("mt-0.5 size-5 shrink-0", look.icon)}
              />
              <span className="tabular-nums">
                <MessageWithRange
                  message={translate(locale, look.message, {
                    range: timeRange,
                  })}
                  timeRange={timeRange}
                />
              </span>
            </p>
          )}
        </div>
        {(kind === "error" || notice === "shortened") && (
          <div key={kind} className={cn("flex flex-wrap gap-2 pl-7", entrance)}>
            {kind === "error" && (
              <Button variant="outline" onClick={onRetry}>
                {translate(locale, "duration.retry")}
              </Button>
            )}
            {/* Also during an error: a booking at 30 minutes can always be undone. */}
            {notice === "shortened" && (
              <Button variant="outline" onClick={onKeep60}>
                {translate(locale, "duration.keep60")}
              </Button>
            )}
          </div>
        )}
      </div>
      {/* Doubles as the card's bottom padding, so saving never changes its height. */}
      <div className="flex h-8 items-center gap-2 text-sm text-text-2">
        {showSaving && (
          <>
            <LoaderCircle
              aria-hidden="true"
              className="size-4 text-primary motion-safe:animate-spin"
            />
            {translate(locale, "duration.saving")}
          </>
        )}
      </div>
    </div>
  )
}

/** Keeps the time range on one line; browsers may break after its dash. */
function MessageWithRange({
  message,
  timeRange,
}: {
  message: string
  timeRange: string
}) {
  const start = message.indexOf(timeRange)
  if (start < 0) return message
  return (
    <>
      {message.slice(0, start)}
      <span className="whitespace-nowrap">{timeRange}</span>
      {message.slice(start + timeRange.length)}
    </>
  )
}
