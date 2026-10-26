"use client";

import * as React from "react";

/**
 * While `active`, asks before the user leaves the page: the browser's own prompt on reload or close,
 * and `message` on any in-app link. The browser's back button is not covered (no reliable hook for it).
 */
export function useLeaveWarning(active: boolean, message: string) {
  React.useEffect(() => {
    if (!active) return;
    const beforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // capture phase on document runs before React's handlers, so a refusal stops next/link too
    const click = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || window.confirm(message)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [active, message]);
}
