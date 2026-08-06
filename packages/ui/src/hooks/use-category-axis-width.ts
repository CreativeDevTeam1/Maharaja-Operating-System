"use client"

import * as React from "react"

const FALLBACK_WIDTH = 96
const MIN_WIDTH = 60
const MAX_WIDTH = 220
const LABEL_PADDING = 20

/**
 * Pixel width for a Recharts category `<YAxis>` sized to the longest label actually
 * being rendered, instead of a fixed guess. A width tuned for English text clips or
 * overlaps Arabic labels of the same string length, since Arabic glyphs render wider
 * per character in most UI fonts — the axis reserves too little room and the text
 * bleeds into the plot area.
 */
function useCategoryAxisWidth(labels: readonly string[], fontSize = 12): number {
  return React.useMemo(() => {
    if (typeof document === "undefined" || labels.length === 0) return FALLBACK_WIDTH

    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    if (!context) return FALLBACK_WIDTH

    context.font = `${fontSize}px sans-serif`
    const longest = labels.reduce(
      (max, label) => Math.max(max, context.measureText(label).width),
      0,
    )

    return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.ceil(longest) + LABEL_PADDING))
  }, [labels, fontSize])
}

export { useCategoryAxisWidth }
