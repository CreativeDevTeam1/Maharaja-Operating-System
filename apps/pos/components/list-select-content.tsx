"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "@maharaja/ui/lib/utils";

/**
 * The options of a long select list (stock items, recipes), opened under its field and scrolled by
 * hand: wheel, touch or the scrollbar. The shared SelectContent adds up/down arrows that scroll on
 * hover and jump back to the chosen item, which fights a manual scroll on a long list.
 */
export function ListSelectContent({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position="popper"
        sideOffset={4}
        collisionPadding={16}
        className={cn(
          "relative z-50 max-h-72 w-(--radix-select-trigger-width) min-w-36 overflow-hidden rounded-md bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport className="max-h-72 overscroll-contain p-1 [scrollbar-width:thin] [touch-action:pan-y]" style={{ overflowY: "auto" }}>
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}
