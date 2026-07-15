import * as React from "react";
import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@maharaja/ui";

type ButtonProps = React.ComponentPropsWithoutRef<typeof Button>;

export type TableActionButtonProps = Omit<ButtonProps, "size" | "aria-label"> & {
  label: string;
  tooltip?: React.ReactNode;
  size?: ButtonProps["size"];
};

/**
 * Standard icon-first action used inside Factory data tables.
 * Keeps hover tooltip, aria-label, and sizing consistent with the alerts queue.
 */
export function TableActionButton({
  label,
  tooltip,
  size = "icon-xs",
  variant = "outline",
  className,
  children,
  ...props
}: TableActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant={variant} size={size} className={`size-11 ${className ?? ""}`.trim()} aria-label={label} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip ?? label}</TooltipContent>
    </Tooltip>
  );
}
