import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button } from "@maharaja/ui";

/**
 * The "Back to …" control at the top of every POS screen: a design-system icon Button
 * that scales with the viewport (32px on phones, 40px on desktop) with the destination as text beside it. The chevron is mirrored
 * once for RTL by the design system, so no per-icon flip here.
 */
export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <div className="mb-4 flex items-center gap-2 sm:mb-7 sm:gap-3 lg:mb-10">
      <Button asChild variant="outline" size="icon-sm" className="size-8 sm:size-9 lg:size-10">
        <Link href={href} aria-label={children}>
          <ChevronLeft aria-hidden="true" className="size-3.5 sm:size-4 lg:size-5" />
        </Link>
      </Button>
      {/* Mouse/touch convenience only: the icon button above is the keyboard and screen-reader target. */}
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="min-w-0 truncate text-xs font-medium text-muted-foreground transition-colors sm:text-sm lg:text-base hover:text-foreground"
      >
        {children}
      </Link>
    </div>
  );
}
