"use client";

import * as React from "react";

/**
 * `navigator.onLine` only means "the OS thinks it has a network interface up" —
 * it goes true the instant Wi-Fi reconnects, even before the API is reachable
 * again. Good enough for "should mutating actions be disabled right now,"
 * which is what every caller of this hook actually needs it for.
 */
export function useOnline(): boolean {
  const [online, setOnline] = React.useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  React.useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return online;
}
