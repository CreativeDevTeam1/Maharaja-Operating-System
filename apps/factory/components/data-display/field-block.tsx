import * as React from "react";
import { Label } from "@maharaja/ui";

export function FieldBlock({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  const controlId = React.useId();
  const element = React.isValidElement(children) ? (children as React.ReactElement<{ id?: string }>) : null;
  const child = element
    ? React.cloneElement(element, {
        id: element.props.id ?? controlId,
      })
    : children;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={controlId} className="text-xs font-medium">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {child}
    </div>
  );
}
