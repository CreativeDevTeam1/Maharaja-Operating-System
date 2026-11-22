"use client";

import * as React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

/**
 * Template for the management hub pages (Menu, Users & Audit, Kitchen, Payment, Day, Platform).
 *
 * The cards sit in a bento grid. The layout is picked from the number of cards so the grid
 * always fills its rectangle with no holes (4 columns on desktop):
 *
 *   1 card        2 cards       3 cards       4 cards       5 cards
 *   A A A A       A A B B       A A B B       A A B B       A A B C
 *   A A A A       A A B B       A A C C       A A C D       A A D E
 *
 *   6 cards       7 cards
 *   A A B C       A A B C
 *   A A D D       A A D D
 *   E E F F       E F G G
 *
 * A is the hero tile (the first step). Tablets get 2 columns (hero full width, an odd last
 * tile stretches), phones get one column. More than 7 cards fall back to a plain grid.
 */

export type HubItem = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
};

type Size = "hero" | "wide" | "small";
type Slot = { lg: string; size: Size };

const HERO_2X2: Slot = { lg: "lg:col-span-2 lg:row-span-2", size: "hero" };
const HERO_FULL: Slot = { lg: "lg:col-span-4 lg:row-span-2", size: "hero" };
const WIDE: Slot = { lg: "lg:col-span-2", size: "wide" };
const SMALL: Slot = { lg: "lg:col-span-1", size: "small" };

/** Desktop slot for each card, by how many cards there are. */
const LAYOUTS: Record<number, Slot[]> = {
  1: [HERO_FULL],
  2: [HERO_2X2, HERO_2X2],
  3: [HERO_2X2, WIDE, WIDE],
  4: [HERO_2X2, WIDE, SMALL, SMALL],
  5: [HERO_2X2, SMALL, SMALL, SMALL, SMALL],
  6: [HERO_2X2, SMALL, SMALL, WIDE, WIDE, WIDE],
  7: [HERO_2X2, SMALL, SMALL, WIDE, SMALL, SMALL, WIDE],
};

const CARD =
  "group relative flex min-w-0 overflow-hidden rounded-xl border border-border/70 bg-card shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function Tile({ item, index, size, className }: { item: HubItem; index: number; size: Size; className: string }) {
  const { t } = usePosTranslation();
  const Icon = item.icon;
  const step = t("hub.step", { n: index + 1 });

  if (size === "hero") {
    return (
      <Link href={item.href} className={`${CARD} flex-col justify-between bg-primary/[0.04] p-4 sm:p-5 lg:p-7 ${className}`}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -end-1 -top-3 select-none text-[6rem] font-bold leading-none text-primary/[0.07] tabular-nums lg:text-[8rem]"
        >
          {index + 1}
        </span>
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/[0.08] text-primary lg:size-12">
            <Icon aria-hidden="true" className="size-5 lg:size-6" />
          </div>
          <span className="text-xs font-medium text-muted-foreground sm:text-sm">{step}</span>
        </div>
        <div className="relative mt-8 lg:mt-10">
          <h2 className="text-base font-semibold lg:text-xl">{item.title}</h2>
          <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm lg:mt-2 lg:text-base">{item.description}</p>
        </div>
      </Link>
    );
  }

  if (size === "wide") {
    return (
      <Link href={item.href} className={`${CARD} items-center gap-3 p-4 sm:gap-4 sm:p-5 lg:p-6 ${className}`}>
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary lg:size-12 lg:rounded-xl">
          <Icon aria-hidden="true" className="size-4 lg:size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">{step}</span>
          <h2 className="text-sm font-semibold lg:text-base">{item.title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{item.description}</p>
        </div>
      </Link>
    );
  }

  return (
    <Link href={item.href} className={`${CARD} flex-col justify-between gap-4 p-4 sm:p-5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary lg:size-10">
          <Icon aria-hidden="true" className="size-4 lg:size-5" />
        </div>
        <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">{step}</span>
      </div>
      <div>
        <h2 className="text-sm font-semibold lg:text-base">{item.title}</h2>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{item.description}</p>
      </div>
    </Link>
  );
}

export function BentoGrid({ items }: { items: HubItem[] }) {
  const layout = LAYOUTS[items.length];
  const count = items.length;

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4 lg:auto-rows-[minmax(9.5rem,auto)] lg:gap-4">
      {items.map((item, i) => {
        const slot = layout?.[i] ?? SMALL;
        // 2-column (tablet) grid: the hero spans both columns, and an odd last tile stretches so there is no gap.
        const sm = i === 0 || (i === count - 1 && count % 2 === 0) ? "sm:col-span-2" : "";
        return <Tile key={item.href} item={item} index={i} size={slot.size} className={`${sm} ${slot.lg}`.trim()} />;
      })}
    </div>
  );
}

export function HubPage({
  appName,
  title,
  subtitle,
  flowNote,
  items,
  backHref = "/preview",
  backLabel,
}: {
  appName: string;
  title: string;
  subtitle: string;
  flowNote?: string;
  items: HubItem[];
  backHref?: string;
  backLabel?: string;
}) {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-dvh bg-muted/40 text-foreground">
      <PosNavbar appName={appName} />
      <div className="mx-auto max-w-7xl px-3 pb-6 pt-6 sm:px-5 sm:pb-8 sm:pt-8 md:px-6 lg:px-8 lg:pb-10 lg:pt-12">
        <BackLink href={backHref}>{backLabel ?? t("common.backToNewOrder")}</BackLink>
        <div>
          <h1 className="!text-lg sm:!text-xl lg:!text-2xl !leading-normal font-semibold">{title}</h1>
          <p className="text-xs text-muted-foreground sm:text-sm lg:text-base">{subtitle}</p>
          {flowNote ? <p className="mt-1 text-[11px] text-muted-foreground sm:text-xs lg:text-sm">{flowNote}</p> : null}
        </div>
        <div className="mt-4 sm:mt-5 lg:mt-6">
          <BentoGrid items={items} />
        </div>
      </div>
    </main>
  );
}
