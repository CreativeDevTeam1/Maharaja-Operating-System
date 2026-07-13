"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./confirm-dialog";

type PendingNavigation =
  | { kind: "href"; href: string }
  | { kind: "back" }
  | null;

export function UnsavedChangesGuard({
  dirty,
  title,
  description,
  leaveLabel,
  stayLabel,
  backHref,
}: {
  dirty: boolean;
  title: string;
  description: string;
  leaveLabel: string;
  stayLabel: string;
  backHref: string;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState<PendingNavigation>(null);
  const bypass = React.useRef(false);

  React.useEffect(() => {
    if (!dirty) return;

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (bypass.current) return;
      event.preventDefault();
      event.returnValue = true;
    }

    function handleDocumentClick(event: MouseEvent) {
      if (bypass.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!target || target.target === "_blank" || target.hasAttribute("download")) return;
      const destination = new URL(target.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      const next = `${destination.pathname}${destination.search}${destination.hash}`;
      if (current === next) return;
      event.preventDefault();
      event.stopPropagation();
      setPending({ kind: "href", href: next });
    }

    const guardState = { ...window.history.state, __maharajaUnsavedGuard: true };
    window.history.pushState(guardState, "", window.location.href);

    function handlePopState() {
      if (bypass.current) return;
      window.history.forward();
      setPending({ kind: "back" });
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [dirty]);

  function confirmNavigation() {
    if (!pending) return;
    bypass.current = true;
    if (pending.kind === "back") {
      router.back();
      window.setTimeout(() => router.replace(backHref), 75);
      return;
    }
    router.push(pending.href);
  }

  return (
    <ConfirmDialog
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open) setPending(null);
      }}
      title={title}
      description={description}
      confirmLabel={leaveLabel}
      cancelLabel={stayLabel}
      variant="destructive"
      onConfirm={confirmNavigation}
    />
  );
}
