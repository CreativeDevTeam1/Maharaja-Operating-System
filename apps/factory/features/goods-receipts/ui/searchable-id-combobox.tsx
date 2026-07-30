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
  portalContainer,
}: {
  value: string;
  options: SearchableOption[];
  onValueChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  emptyLabel: string;
  className?: string;
  portalContainer?: React.RefObject<HTMLElement | null>;
}) {
  const [query, setQuery] = React.useState("");
  const [portalContainer, setPortalContainer] = React.useState<HTMLElement | null>(null);
  const rememberPortalContainer = React.useCallback((input: HTMLInputElement | null) => {
    setPortalContainer(input?.closest<HTMLElement>('[data-slot="dialog-content"]') ?? null);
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
      onInputValueChange={(inputValue) => setQuery(inputValue === selectedLabel ? "" : inputValue)}
      onOpenChange={(open) => {
        if (open) setQuery("");
      }}
      onValueChange={(nextValue) => {
        if (typeof nextValue === "string" && nextValue) onValueChange(nextValue);
        setQuery("");
      }}
    >
      <ComboboxInput
        ref={rememberPortalContainer}
        className={className}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      <ComboboxContent portalContainer={portalContainer}>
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
