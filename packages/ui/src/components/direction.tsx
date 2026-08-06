"use client"

import * as React from "react"
import { Direction } from "radix-ui"
import { useLanguagePreference } from "#providers/app-preferences-provider"

function DirectionProvider({
  dir,
  direction,
  children,
}: React.ComponentProps<typeof Direction.DirectionProvider> & {
  direction?: React.ComponentProps<typeof Direction.DirectionProvider>["dir"]
}) {
  return (
    <Direction.DirectionProvider dir={direction ?? dir}>
      {children}
    </Direction.DirectionProvider>
  )
}

/**
 * `dir` on `<html>` and `document.documentElement.dir` both update the instant the user
 * toggles language client-side, which is why plain CSS/logical-property RTL layout reacts
 * immediately. This Radix context does not: a plain `DirectionProvider` only gets a `dir`
 * once, from whoever renders it (the root layout, from the initial SSR cookie), and never
 * again — so anything reading it via `useDirection` (chart axis orientation, Sheet/Toast
 * slide-in side, Progress fill direction) stays stuck at the page's first-load language
 * until a full reload. Use this instead of `DirectionProvider` at the app root so it tracks
 * the live language from `AppPreferencesProvider`.
 */
function SyncedDirectionProvider({ children }: { children: React.ReactNode }) {
  const { language } = useLanguagePreference()
  return (
    <Direction.DirectionProvider dir={language === "ar" ? "rtl" : "ltr"}>
      {children}
    </Direction.DirectionProvider>
  )
}

const useDirection = Direction.useDirection

export { DirectionProvider, SyncedDirectionProvider, useDirection }
