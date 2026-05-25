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
    listHeight: string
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
    listHeight: "h-6 md:h-7 lg:h-8",
    triggerHeight: "h-4 md:h-5 lg:h-6",
    triggerText: "text-[10px] md:text-[11px] lg:text-xs",
    triggerPx: "px-1.5 md:px-2 lg:px-2.5",
    triggerGap: "gap-0.5 md:gap-1",
    badgeHeight: "h-3 md:h-3.5 lg:h-4",
    badgeText: "text-[8px] md:text-[9px] lg:text-[10px]",
    selectHeight: "h-7 md:h-7",
    selectText: "text-xs",
  },
  default: {
    listHeight: "h-8 lg:h-9",
    triggerHeight: "h-6 lg:h-7",
    triggerText: "text-xs lg:text-sm",
    triggerPx: "px-2.5 lg:px-3",
    triggerGap: "gap-1 lg:gap-1.5",
    badgeHeight: "h-3.5 lg:h-4",
    badgeText: "text-[9px] lg:text-[10px]",
    selectHeight: "h-8 sm:h-9",
    selectText: "text-xs sm:text-sm",
  },
  lg: {
    listHeight: "h-9 lg:h-10",
    triggerHeight: "h-7 lg:h-8",
    triggerText: "text-xs lg:text-sm xl:text-base",
    triggerPx: "px-3 lg:px-4",
    triggerGap: "gap-1.5",
    badgeHeight: "h-4 lg:h-5",
    badgeText: "text-[10px] lg:text-xs",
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
}: {
  tabs: TabOption[]
  value: string
  onValueChange: (v: string) => void
  size?: Size
}) {
  const s = sizeStyles[size]

  return (
    <>
      <div className="md:hidden">
        <Select value={value} onValueChange={onValueChange}>
          <SelectTrigger
            className={`${s.selectHeight} ${s.selectText} w-full bg-muted/60 border-border`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tabs.map((tab) => (
              <SelectItem key={tab.value} value={tab.value} className={s.selectText}>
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

      <div className="hidden md:block overflow-x-auto">
        <TabsList className={`${s.listHeight} bg-muted/60 gap-0.5 w-auto`}>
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
                    `${s.badgeHeight} ${s.badgeText} px-1 min-w-[16px] font-mono`
                  }
                >
                  {tab.count}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </>
  )
}

export { ResponsiveTabsList }
