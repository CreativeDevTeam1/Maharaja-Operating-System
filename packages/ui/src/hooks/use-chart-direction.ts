"use client"

import { useDirection } from "#components/direction"

/** Logical chart-axis values that keep chronological and categorical plots readable in RTL. */
function useChartDirection() {
  const direction = useDirection()
  const isRtl = direction === "rtl"

  return {
    direction,
    isRtl,
    reversed: isRtl,
    yAxisOrientation: isRtl ? "right" : "left",
  } as const
}

export { useChartDirection }
