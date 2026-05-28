"use client";

import * as React from "react";
import { CalendarDays } from "lucide-react";
import { Button, Calendar, Popover, PopoverContent, PopoverTrigger } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { formatDateValue, parseDateValue } from "../../domain/formatting";

export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  dir,
}: {
  value: string;
  onChange(value: string): void;
  placeholder: string;
  disabled?: boolean;
  dir?: "ltr" | "rtl";
}) {
  const [open, setOpen] = React.useState(false);
  const selected = parseDateValue(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn("h-9 w-full justify-start gap-2 px-2.5 text-start font-normal", !value && "text-muted-foreground")}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate" dir="ltr">
            {value || placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align={dir === "rtl" ? "end" : "start"} className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (!date) return;
            onChange(formatDateValue(date));
            setOpen(false);
          }}
          captionLayout="dropdown"
        />
      </PopoverContent>
    </Popover>
  );
}
