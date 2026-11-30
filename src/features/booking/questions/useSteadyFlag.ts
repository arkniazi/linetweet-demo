import { useEffect, useRef, useState } from "react"

const SHOW_AFTER_MS = 500
const MIN_VISIBLE_MS = 600

/** Follows `active`, but ignores short bursts and stays on long enough to be read. */
export function useSteadyFlag(active: boolean): boolean {
  const [visible, setVisible] = useState(false)
  const shownAt = useRef(0)

  useEffect(() => {
    if (active === visible) return
    const delay = active
      ? SHOW_AFTER_MS
      : Math.max(0, shownAt.current + MIN_VISIBLE_MS - Date.now())
    const timer = setTimeout(() => {
      if (active) shownAt.current = Date.now()
      setVisible(active)
    }, delay)
    return () => clearTimeout(timer)
  }, [active, visible])

  return visible
}
