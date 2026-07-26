"use client"

import { AppToaster } from "./toast"

/**
 * @deprecated Mount `AppToaster` once and publish through `notify`.
 * This alias keeps existing monorepo imports on the centralized manager.
 */
const Toaster = AppToaster

export { Toaster }
