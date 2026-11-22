"use client";

import * as React from "react";
import { Bell, ChevronDown, LoaderCircle, LogOut } from "lucide-react";
import {
  AppNavbar, Avatar, AvatarFallback, Button,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { toast } from "sonner";
import { usePosTranslation } from "@/lib/use-pos-translation";

function AccountActions() {
  const { t, dir } = usePosTranslation();
  const { status, session, logout } = useSession();
  const [busy, setBusy] = React.useState(false);
  if (status !== "authenticated") return null;

  const name = session?.user.name?.trim() || t("account.user");
  const words = name.split(/\s+/);
  const initials = (words.length > 1
    ? `${Array.from(words[0])[0]}${Array.from(words[words.length - 1])[0]}`
    : Array.from(name).slice(0, 2).join("")).toLocaleUpperCase();
  const role = (session?.user.role ?? "").replace(/^pos_/, "");
  const roleKey = `account.role.${role}`;
  const roleLabel = t(roleKey) === roleKey
    ? role.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2")
    : t(roleKey);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
      window.location.replace("/login");
    } catch {
      setBusy(false);
      toast.error(t("account.signOutError"));
    }
  }

  return (
    <DropdownMenu dir={dir}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="group h-11 w-full justify-between gap-2 rounded-sm px-2 sm:w-auto sm:justify-center"
          aria-label={t("account.menu", { name })}
          disabled={busy}
        >
          <Avatar aria-hidden="true">
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-start text-sm font-medium sm:hidden" title={name}>{name}</span>
          <ChevronDown aria-hidden="true" className="ms-auto size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 sm:ms-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-64 rounded-xl p-2" aria-label={t("account.title")}>
        <DropdownMenuLabel className="px-2 py-3">
          <span className="block text-[11px] text-muted-foreground">{t("account.signedIn")}</span>
          <span className="mt-1 block truncate text-sm font-semibold text-foreground" title={name}>{name}</span>
          {roleLabel && <span className="mt-0.5 block truncate text-xs font-normal" title={roleLabel}>{roleLabel}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="mx-0" />
        <DropdownMenuItem disabled className="min-h-12 gap-3 rounded-lg data-disabled:opacity-70">
          <Bell aria-hidden="true" />
          <span>
            <span className="block">{t("account.notifications")}</span>
            <span className="block text-xs text-muted-foreground">{t("account.notificationsUnavailable")}</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="mx-0 mb-2" />
        <DropdownMenuItem
          disabled={busy}
          className="min-h-10 justify-center rounded-lg bg-primary font-semibold text-primary-foreground focus:bg-primary/90 focus:text-primary-foreground focus:**:text-primary-foreground"
          onSelect={() => { void signOut(); }}
        >
          {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <LogOut aria-hidden="true" />}
          {t("auth.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PosNavbar({ appName }: { appName: string }) {
  return <AppNavbar appName={appName} actions={<AccountActions />} />;
}
