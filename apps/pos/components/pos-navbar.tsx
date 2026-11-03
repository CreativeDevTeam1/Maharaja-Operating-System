"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { AppNavbar, Button } from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { usePosTranslation } from "@/lib/use-pos-translation";

function AccountActions() {
  const { t } = usePosTranslation();
  const { status, session, logout } = useSession();
  const [busy, setBusy] = React.useState(false);
  if (status !== "authenticated") return null;

  return (
    <Button
      variant="ghost"
      aria-label={t("auth.signOut")}
      loading={busy}
      onClick={async () => {
        setBusy(true);
        await logout();
        window.location.replace("/login");
      }}
    >
      <span className="hidden sm:inline">{session?.user.name}</span>
      <LogOut />
      <span className="hidden md:inline">{t("auth.signOut")}</span>
    </Button>
  );
}

export function PosNavbar({ appName }: { appName: string }) {
  return <AppNavbar appName={appName} actions={<AccountActions />} />;
}
