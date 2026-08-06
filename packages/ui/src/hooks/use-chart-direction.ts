"use client"

/**
 * Chart axis direction. Plots always read left-to-right — value axis on the left,
 * time oldest-first, horizontal bars growing rightward — in Arabic as well as
 * English, so an axis reads identically whichever language the page is in.
 *
 * Deliberately *not* derived from the UI language: Arabic mirrors the page chrome
 * but keeps its plots unmirrored.
 */
// ponytail: constant, not language-derived. Keeps the `use` prefix and hook shape so
// the two chart files stay untouched. To let Arabic mirror again:
//   const isRtl = useDirection() === "rtl"   // from "#components/direction"
//   return { reversed: isRtl, yAxisOrientation: isRtl ? "right" : "left" } as const
function useChartDirection() {
  return {
    reversed: false,
    yAxisOrientation: "left",
  } as const
}

export { useChartDirection }
