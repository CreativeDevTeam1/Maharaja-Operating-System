import * as React from "react";
import { Label, FieldControlProvider } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

export function FieldBlock({
  label,
  children,
  required,
  className,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}) {
  const controlId = React.useId();
  const labelId = `${controlId}-label`;
  // Associate the visible label with the control. `id`/`htmlFor` covers native
  // inputs; `aria-labelledby` covers custom/wrapped controls (Radix Select
  // trigger, comboboxes) that forward ARIA props to their focusable element but
  // not a plain `id`. We clone onto the FIRST element child so the common
  // `<Control/> + <FieldError/>` pattern (children is an array) still associates,
  // and never clobber an aria-label the control already sets.
  const childNodes = React.Children.toArray(children);
  const controlIndex = childNodes.findIndex((node) => React.isValidElement(node));
  const child = childNodes.map((node, index) => {
    if (index !== controlIndex || !React.isValidElement(node)) return node;
    const el = node as React.ReactElement<{
      id?: string;
      "aria-labelledby"?: string;
      "aria-label"?: string;
    }>;
    return React.cloneElement(el, {
      id: el.props.id ?? controlId,
      "aria-labelledby": el.props["aria-label"]
        ? undefined
        : el.props["aria-labelledby"] ?? labelId,
    });
  });

  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label id={labelId} htmlFor={controlId} className="text-xs font-medium">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger-foreground">
            {" "}
            *
          </span>
        ) : null}
      </Label>
      <FieldControlProvider controlId={controlId} labelId={labelId}>
        {child}
      </FieldControlProvider>
    </div>
  );
}
