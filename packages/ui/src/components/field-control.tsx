"use client"

import * as React from "react"

/**
 * Lightweight context that lets a field wrapper (e.g. the app's `FieldBlock`)
 * hand its visible `<Label>` id down to composite controls whose focusable
 * element is not the direct child that receives `htmlFor`/`id` — most notably
 * the Radix `SelectTrigger` button. Controls read this and fall back to it for
 * their accessible name when no explicit `aria-label`/`aria-labelledby` is set.
 */
export type FieldControlContextValue = {
  controlId?: string
  labelId?: string
}

export const FieldControlContext = React.createContext<FieldControlContextValue>({})

export function useFieldControl() {
  return React.useContext(FieldControlContext)
}

export function FieldControlProvider({
  controlId,
  labelId,
  children,
}: FieldControlContextValue & { children: React.ReactNode }) {
  const value = React.useMemo(() => ({ controlId, labelId }), [controlId, labelId])
  return <FieldControlContext.Provider value={value}>{children}</FieldControlContext.Provider>
}
