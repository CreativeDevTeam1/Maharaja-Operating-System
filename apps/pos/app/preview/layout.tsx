"use client";

import { RouteGuard } from "@/lib/guards";

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <RouteGuard>{children}</RouteGuard>;
}
