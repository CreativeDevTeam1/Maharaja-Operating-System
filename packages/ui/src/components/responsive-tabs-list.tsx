"use client"

import * as React from "react"
import { TabsList, TabsTrigger } from "#components/tabs"
import { Badge } from "#components/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/select"

export type TabOption = {
  value: string
  label: React.ReactNode
  count?: number
  badgeClassName?: string
}

type Size = "sm" | "default" | "lg"

const sizeStyles: Record<
  Size,
  {
    triggerHeight: string
    triggerText: string
    triggerPx: string
    triggerGap: string
    badgeHeight: string
    badgeText: string
    selectHeight: string
    selectText: string
  }
> = {
  sm: {
    triggerHeight: "h-6",
    triggerText: "text-xs",
    triggerPx: "px-2.5",
    triggerGap: "gap-1",
    badgeHeight: "h-4",
    badgeText: "text-[10px]",
    selectHeight: "h-7",
    selectText: "text-xs",
  },
  default: {
    triggerHeight: "h-7",
    triggerText: "text-sm",
    triggerPx: "px-3",
    triggerGap: "gap-1.5",
    badgeHeight: "h-4",
    badgeText: "text-[10px]",
    selectHeight: "h-8 sm:h-9",
    selectText: "text-xs sm:text-sm",
  },
  lg: {
    triggerHeight: "h-8",
    triggerText: "text-base",
    triggerPx: "px-4",
    triggerGap: "gap-1.5",
    badgeHeight: "h-5",
    badgeText: "text-xs",
    selectHeight: "h-9 sm:h-10",
    selectText: "text-sm",
  },
}

/**
 * Tab strip that degrades to a Select on small screens.
 * Must be used inside a controlled <Tabs value={...} onValueChange={...}>.
 */
function ResponsiveTabsList({
  tabs,
  value,
  onValueChange,
  size = "default",
  ariaLabel,
}: {
  tabs: TabOption[]
  value: string
  onValueChange: (v: string) => void
  size?: Size
  ariaLabel: string
}) {
  const selectStyles = sizeStyles[size]

  function renderTabsList(listSize: Size, className: string) {
    const s = sizeStyles[listSize]

    return (
      <div className={className}>
        <TabsList size={listSize} className="w-auto gap-0.5 bg-muted/60">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className={`${s.triggerText} ${s.triggerHeight} ${s.triggerPx} ${s.triggerGap}`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <Badge
                  variant="secondary"
                  className={
                    tab.badgeClassName ??
                    `${s.badgeHeight} ${s.badgeText} min-w-[16px] px-1 font-mono`
                  }
                >
                  {tab.count}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    )
  }

  return (
    <>
      <div className="lg:hidden">
        <Select value={value} onValueChange={onValueChange}>
          <SelectTrigger
            aria-label={ariaLabel}
            className={`${selectStyles.selectHeight} ${selectStyles.selectText} w-full border-border bg-muted/60`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tabs.map((tab) => (
              <SelectItem key={tab.value} value={tab.value} className={selectStyles.selectText}>
                {tab.count !== undefined ? (
                  <>
                    {tab.label} <span className="text-muted-foreground">({tab.count})</span>
                  </>
                ) : (
                  tab.label
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {renderTabsList("sm", "hidden overflow-x-auto lg:block xl:hidden")}
      {renderTabsList("default", "hidden overflow-x-auto xl:block 2xl:hidden")}
      {renderTabsList("lg", "hidden overflow-x-auto 2xl:block")}
    </>
  )
}

export { ResponsiveTabsList }
