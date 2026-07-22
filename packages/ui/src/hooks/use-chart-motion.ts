"use client"

import * as React from "react"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function readReducedMotion() {
  if (typeof window === "undefined") return false
  return (
    window.matchMedia(REDUCED_MOTION_QUERY).matches ||
    document.documentElement.classList.contains("reduced-motion-preview")
  )
}

/** Shared Recharts animation contract for user preferences and Storybook QA. */
function useChartMotion() {
  const [reduced, setReduced] = React.useState(readReducedMotion)

  React.useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY)
    const update = () => setReduced(readReducedMotion())
    const observer = new MutationObserver(update)

    media.addEventListener("change", update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    update()

    return () => {
      media.removeEventListener("change", update)
      observer.disconnect()
    }
  }, [])

  return {
    reducedMotion: reduced,
    isAnimationActive: !reduced,
    animationDuration: reduced ? 0 : 300,
  } as const
}

export { useChartMotion }
