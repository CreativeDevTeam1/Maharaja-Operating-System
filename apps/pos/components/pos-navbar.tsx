"use client";

import * as React from "react";
import { AppNavbar, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { branchApi, type MyOutlet } from "@/lib/branch-api";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STORAGE_KEY = "pos-outlet";

function readStored() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Switches the outlet the user is working in. Not rendered when they only have one. */
function OutletPicker() {
  const { t, language } = usePosTranslation();
  const { status } = useSession();
  const [outlets, setOutlets] = React.useState<MyOutlet[]>([]);
  const [current, setCurrent] = React.useState("");

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let live = true;
    branchApi.myOutlets().then(
      (list) => {
        if (!live) return;
        const stored = readStored();
        setOutlets(list);
        setCurrent(list.find((o) => o.id === stored)?.id ?? list.find((o) => o.isDefault)?.id ?? list[0]?.id ?? "");
      },
      () => live && setOutlets([]),
    );
    return () => {
      live = false;
    };
  }, [status]);

  if (outlets.length < 2) return null;

  function pick(id: string) {
    setCurrent(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // storage blocked: the choice lasts until reload
    }
  }

  return (
    <Select value={current} onValueChange={pick}>
      <SelectTrigger aria-label={t("outlet.switch")} className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {outlets.map((o) => (
          <SelectItem key={o.id} value={o.id}>
            {language === "ar" ? o.nameAr : o.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function PosNavbar({ appName }: { appName: string }) {
  return <AppNavbar appName={appName} actions={<OutletPicker />} />;
}
