import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "./lib/cn";

// Compact native select (pagination, short lists): the list of the browser, styled like the inputs
// <NativeSelect value={…} onChange={(e) => …}><option>…</option></NativeSelect>
export const NativeSelect = React.forwardRef(({ className, children, ...props }, ref) => (
  <span className={cn("relative inline-flex", className)}>
    <select
      ref={ref}
      className="h-6 cursor-pointer appearance-none rounded border border-solid border-border-strong bg-background py-0 pl-2 pr-6 font-sans text-xs text-foreground outline-none transition-shadow hover:bg-hover focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 disabled:cursor-default disabled:opacity-50"
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      className="pointer-events-none absolute right-1.5 top-1/2 size-3 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
  </span>
));
NativeSelect.displayName = "NativeSelect";
