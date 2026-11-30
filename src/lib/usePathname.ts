import { useSyncExternalStore, type MouseEvent } from "react"

// pushState fires no event, so navigate() has to notify the hook itself.
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("popstate", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("popstate", listener)
  }
}

function getPathname() {
  return window.location.pathname.replace(/\/+$/, "") || "/"
}

/** The current path without a trailing slash. Follows navigate() and browser back and forward. */
export function usePathname() {
  return useSyncExternalStore(subscribe, getPathname)
}

export function navigate(path: string) {
  window.history.pushState(null, "", path)
  window.scrollTo(0, 0)
  listeners.forEach((listener) => listener())
}

/** Props for an in-app link. Opening it in a new tab or window stays with the browser. */
export function linkProps(path: string) {
  return {
    href: path,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      const opensElsewhere =
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      if (event.defaultPrevented || opensElsewhere) return
      event.preventDefault()
      navigate(path)
    },
  }
}
