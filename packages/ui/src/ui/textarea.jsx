import React from "react";
import { cn } from "./lib/cn";

// Multi-line text input of the design system (same look as Input)
export const Textarea = React.forwardRef(({ className, invalid, rows = 4, ...props }, ref) => (
  <textarea
    ref={ref}
    rows={rows}
    aria-invalid={invalid ? "true" : undefined}
    className={cn(
      "block min-h-[72px] w-full min-w-0 resize-y rounded border border-solid border-border-strong bg-background px-2.5 py-1.5 font-sans text-sm font-normal leading-5 text-foreground shadow-none outline-none placeholder:text-muted focus:border-primary focus:ring-[3px] focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-sidebar aria-[invalid=true]:border-danger",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
