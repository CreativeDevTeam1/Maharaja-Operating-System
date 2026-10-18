"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { AppNavbar, Button, EmptyState, ErrorState, PageLoading } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";

/* ------------------------------------------------------------------ */
/* Mock data. Values starting with "@" are catalogue keys, resolved at */
/* render time so the same mock reads correctly in English and Arabic. */
/* ------------------------------------------------------------------ */

export type RoleId = "waiter" | "cashier" | "supervisor" | "manager";

export const ROLE_IDS: RoleId[] = ["waiter", "cashier", "supervisor", "manager"];

export const OUTLETS = [
  { id: "hall", name: "@branch.outlet.hall", code: "HALL", type: "@branch.type.dineIn", active: true },
  { id: "terrace", name: "@branch.outlet.terrace", code: "TER", type: "@branch.type.dineIn", active: true },
  { id: "counter", name: "@branch.outlet.counter", code: "CNT", type: "@branch.type.counter", active: true },
  { id: "delivery", name: "@branch.outlet.delivery", code: "DLV", type: "@branch.type.delivery", active: false },
];

export type PreviewUser = {
  id: string;
  name: string;
  username: string;
  role: RoleId;
  outlets: string[];
  defaultOutlet: string;
  active: boolean;
};

export const SEED_USERS: PreviewUser[] = [
  { id: "u1", name: "Ahmed Samir", username: "ahmed.s", role: "waiter", outlets: ["hall", "terrace"], defaultOutlet: "hall", active: true },
  { id: "u2", name: "Omar Khaled", username: "omar.k", role: "cashier", outlets: ["counter"], defaultOutlet: "counter", active: true },
  { id: "u3", name: "Mona Kamal", username: "mona.k", role: "manager", outlets: ["hall", "terrace", "counter", "delivery"], defaultOutlet: "hall", active: true },
  { id: "u4", name: "Salma Nabil", username: "salma.n", role: "supervisor", outlets: ["hall"], defaultOutlet: "hall", active: false },
];

export const PERMISSIONS = [
  { code: "order.create", key: "roles.perm.createOrder", group: "roles.group.orders" },
  { code: "order.voidItem", key: "roles.perm.voidItem", group: "roles.group.orders" },
  { code: "order.discount", key: "roles.perm.discount", group: "roles.group.orders" },
  { code: "payment.take", key: "roles.perm.takePayment", group: "roles.group.payments" },
  { code: "payment.refund", key: "roles.perm.refund", group: "roles.group.payments" },
  { code: "payment.reprint", key: "roles.perm.reprint", group: "roles.group.payments" },
  { code: "cash.openDrawer", key: "roles.perm.openDrawer", group: "roles.group.cash" },
  { code: "cash.closeShift", key: "roles.perm.closeShift", group: "roles.group.cash" },
  { code: "admin.users", key: "roles.perm.manageUsers", group: "roles.group.admin" },
  { code: "admin.audit", key: "roles.perm.viewAudit", group: "roles.group.admin" },
];

export const SEED_ROLE_PERMISSIONS: Record<RoleId, string[]> = {
  waiter: ["order.create"],
  cashier: ["order.create", "payment.take", "payment.reprint", "cash.openDrawer"],
  supervisor: ["order.create", "order.voidItem", "payment.take", "payment.reprint", "cash.openDrawer", "cash.closeShift"],
  manager: PERMISSIONS.map((p) => p.code),
};

/* ------------------------------------------------------------------ */
/* Audit store. Module-level so entries written on one preview screen  */
/* (user saved, role ticked, order voided) show up in the viewer.      */
/* Sentences are templates + params, never pre-rendered text.          */
/* ------------------------------------------------------------------ */

export type AuditChange = { field: string; before: string; after: string };

export type AuditEntry = {
  id: string;
  event: string;
  params: Record<string, string>;
  actor: string;
  time: string;
  changes?: AuditChange[];
};

const SEED_AUDIT: AuditEntry[] = [
  {
    id: "a3",
    event: "audit.event.roleChanged",
    params: { user: "Omar Khaled", from: "@role.waiter", to: "@role.cashier" },
    actor: "Mona Kamal",
    time: "11:20",
    changes: [{ field: "audit.field.role", before: "@role.waiter", after: "@role.cashier" }],
  },
  {
    id: "a2",
    event: "audit.event.permissionGranted",
    params: { role: "@role.cashier", permission: "@roles.perm.reprint" },
    actor: "Mona Kamal",
    time: "10:42",
    changes: [{ field: "audit.field.access", before: "@audit.value.notAllowed", after: "@audit.value.allowed" }],
  },
  {
    id: "a1",
    event: "audit.event.loginFailed",
    params: { user: "ahmed.s" },
    actor: "@audit.actor.system",
    time: "09:58",
  },
];

const AUDIT_KEY = "pos-preview-audit";

function loadAudit(): AuditEntry[] {
  try {
    const raw = window.sessionStorage.getItem(AUDIT_KEY);
    return raw ? (JSON.parse(raw) as AuditEntry[]) : SEED_AUDIT;
  } catch {
    return SEED_AUDIT;
  }
}

/** Read on demand (client only), kept in sessionStorage so a reload doesn't lose the demo flow. */
export function getAudit(): AuditEntry[] {
  return typeof window === "undefined" ? SEED_AUDIT : loadAudit();
}

export function addAudit(entry: Omit<AuditEntry, "id" | "time">) {
  const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const next = [{ ...entry, id: `a${Date.now()}`, time }, ...loadAudit()];
  try {
    window.sessionStorage.setItem(AUDIT_KEY, JSON.stringify(next));
  } catch {
    // storage blocked: the entry is simply not remembered
  }
}

/** Resolve a mock value: "@key" is looked up in the catalogue, anything else is shown as typed. */
export function useResolve() {
  const { t } = usePosTranslation();
  return React.useCallback((value: string) => (value.startsWith("@") ? t(value.slice(1)) : value), [t]);
}

/* ------------------------------------------------------------------ */
/* Page shell: navbar, back link, title and the preview-state switch.  */
/* The switch lets the client see loading / empty / error / denied     */
/* without a backend. It is a review aid, not product UI.              */
/* ------------------------------------------------------------------ */

export type PreviewState = "ready" | "loading" | "empty" | "error" | "denied";

const STATES: PreviewState[] = ["ready", "loading", "empty", "error", "denied"];

type PreviewPageProps = {
  /** Navbar title key; defaults to the Users, Roles & Audit epic. */
  appNameKey?: string;
  title: string;
  subtitle?: string;
  back?: { href: string; label: string };
  /** Next screen in the demo flow; shown under the content when the page is in its normal state. */
  next?: { href: string; label: string };
  actions?: React.ReactNode;
  emptyTitle: string;
  emptyDesc: string;
  emptyIcon?: React.ElementType;
  emptyAction?: React.ReactNode;
  children: React.ReactNode;
  width?: string;
};

export function PreviewPage({
  appNameKey = "nav.admin",
  title,
  subtitle,
  back,
  next,
  actions,
  emptyTitle,
  emptyDesc,
  emptyIcon,
  emptyAction,
  children,
  width = "max-w-6xl",
}: PreviewPageProps) {
  const { t } = usePosTranslation();
  const [state, setState] = React.useState<PreviewState>("ready");

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <AppNavbar appName={t(appNameKey)} />
      <div className={`mx-auto px-4 py-10 sm:px-6 ${width}`}>
        <Link
          href={back?.href ?? "/preview/admin"}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {back?.label ?? t("common.backToAdmin")}
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="!text-lg !leading-normal font-semibold">{title}</h1>
            {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          {state === "ready" ? actions : null}
        </div>

        <div
          role="group"
          aria-label={t("state.label")}
          className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 p-1.5"
        >
          <span className="px-2 text-xs font-medium text-muted-foreground">{t("state.label")}</span>
          {STATES.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={state === s ? "default" : "ghost"}
              aria-pressed={state === s}
              onClick={() => setState(s)}
            >
              {t(`state.${s}`)}
            </Button>
          ))}
        </div>

        <div className="mt-4">
          {state === "ready" && children}
          {state === "ready" && next ? (
            <div className="mt-6 flex justify-end">
              <Button asChild className={touch.comfortable}>
                <Link href={next.href}>
                  {t("common.nextStep", { step: next.label })} <ChevronRight className="rtl:rotate-180" />
                </Link>
              </Button>
            </div>
          ) : null}
          {state === "loading" && <PageLoading fullscreen={false} label={t("state.loadingLabel")} />}
          {state === "empty" && (
            <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDesc} action={emptyAction} />
          )}
          {state === "error" && (
            <ErrorState
              title={t("state.errorTitle")}
              description={t("state.errorDesc")}
              retryLabel={t("common.retry")}
              onRetry={() => setState("ready")}
            />
          )}
          {state === "denied" && (
            <EmptyState icon={Lock} title={t("state.deniedTitle")} description={t("state.deniedDesc")} />
          )}
        </div>
      </div>
    </main>
  );
}
