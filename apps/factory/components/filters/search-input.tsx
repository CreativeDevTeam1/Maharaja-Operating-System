import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

export type SearchInputProps = Omit<React.ComponentPropsWithoutRef<typeof Input>, "type"> & {
  /** Tooltip / accessible label for the search box. */
  ariaLabel?: string;
};

/**
 * Input with a leading search icon. Use for free-text search filters
 * (SKU lookup, supplier name, free-text inside a filter bar).
 *
 * The icon is positioned at `start-2.5` so it flips correctly under RTL.
 */
export function SearchInput({ className, ariaLabel, ...props }: SearchInputProps) {
  return (
    <div className="relative">
      <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
      <Input {...props} type="search" aria-label={ariaLabel} className={cn("ps-8", className)} />
    </div>
  );
}
