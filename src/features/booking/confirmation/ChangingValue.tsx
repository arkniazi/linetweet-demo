import { useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"

interface ChangingValueProps {
  /** A new value here is a change worth showing. New children alone, such as a translation, are not. */
  value: string | number
  children: ReactNode
}

/**
 * Fades a value in when it changes, never on load. Silent for screen readers:
 * whoever changes the duration announces it, once, with the reason.
 */
export function ChangingValue({ value, children }: ChangingValueProps) {
  const [shown, setShown] = useState(value)
  const [hasChanged, setHasChanged] = useState(false)

  if (value !== shown) {
    setShown(value)
    setHasChanged(true)
  }

  return (
    <span
      key={value} // a new element restarts the animation
      className={cn(
        "inline-block tabular-nums",
        hasChanged &&
          "animate-in duration-250 ease-out fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none"
      )}
    >
      {children}
    </span>
  )
}
