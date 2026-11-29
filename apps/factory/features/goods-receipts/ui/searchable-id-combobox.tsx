"use client";

import * as React from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@maharaja/ui";

export type SearchableOption = {
  value: string;
  label: string;
};

/**
 * Id-valued combobox that displays a human label while filtering on it.
 *
 * Wraps the shared Combobox so supplier and SKU pickers behave identically
 * wherever the goods-receipt workflow needs one.
 */
export function SearchableIdCombobox({
  value,
  options,
  onValueChange,
  placeholder,
  ariaLabel,
  emptyLabel,
  className,
  onKeyDown,
}: {
  value: string;
  options: SearchableOption[];
  onValueChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  emptyLabel: string;
  className?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
}) {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [detectedPortalContainer, setDetectedPortalContainer] = React.useState<HTMLElement | null>(null);
  const rememberPortalContainer = React.useCallback((input: HTMLInputElement | null) => {
    setDetectedPortalContainer(input?.closest<HTMLElement>('[data-slot="dialog-content"]') ?? null);
  }, []);
  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredOptions = normalizedQuery
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(normalizedQuery))
    : options;

  return (
    <Combobox
      value={value}
      filter={null}
      itemToStringLabel={(optionValue) =>
        options.find((option) => option.value === optionValue)?.label ?? ""
      }
      // Opening clears the box so typing searches from scratch; closed, it shows the selection.
      inputValue={open ? query : selectedLabel}
      onInputValueChange={(inputValue) => {
        if (open) setQuery(inputValue);
      }}
      open={open}
      onOpenChange={(nextOpen) => {
        setQuery("");
        setOpen(nextOpen);
      }}
      onValueChange={(nextValue) => {
        if (typeof nextValue === "string" && nextValue) onValueChange(nextValue);
        setQuery("");
      }}
    >
      <ComboboxInput
        ref={rememberPortalContainer}
        className={className}
        placeholder={open && selectedLabel ? selectedLabel : placeholder}
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
      />
      {/* Portal defaults to document.body when this combobox isn't inside a dialog — only
          override it once a dialog ancestor is actually found, so the popup keeps rendering
          on plain pages instead of being told to portal into a null container. */}
      <ComboboxContent portalContainer={detectedPortalContainer ?? undefined}>
        <ComboboxList>
          {filteredOptions.length === 0 ? (
            <div role="status" className="w-full py-2 text-center text-sm text-muted-foreground">
              {emptyLabel}
            </div>
          ) : (
            filteredOptions.map((option) => (
              <ComboboxItem key={option.value} value={option.value}>
                {option.label}
              </ComboboxItem>
            ))
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
