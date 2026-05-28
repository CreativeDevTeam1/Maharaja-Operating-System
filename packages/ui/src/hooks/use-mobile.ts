import * as React from "react"

const MOBILE_BREAKPOINT = 768

export function useIsMobile(breakpoint = MOBILE_BREAKPOINT) {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    let cancelled = false
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < breakpoint)
    }
    mql.addEventListener("change", onChange)
    queueMicrotask(() => {
      if (!cancelled) onChange()
    })
    return () => {
      cancelled = true
      mql.removeEventListener("change", onChange)
    }
  }, [breakpoint])

  return !!isMobile
}
