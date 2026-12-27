import * as SeparatorPrimitive from "@radix-ui/react-separator";
import { cn } from "./lib/cn";

// Keyboard shortcut: <Kbd>⌘K</Kbd>
export const Kbd = ({ className, ...props }) => (
  <kbd
    className={cn(
      "inline-flex h-[18px] items-center rounded-sm border border-solid border-border bg-sidebar px-1.5 font-sans text-2xs font-normal text-muted",
      className
    )}
    {...props}
  />
);

export const Separator = ({ className, orientation = "horizontal", ...props }) => (
  <SeparatorPrimitive.Root
    decorative
    orientation={orientation}
    className={cn("shrink-0 bg-border", orientation === "horizontal" ? "h-px w-full" : "h-full w-px", className)}
    {...props}
  />
);

// Text only read by screen readers
export const VisuallyHidden = ({ className, ...props }) => (
  <span
    className={cn("absolute size-px overflow-hidden whitespace-nowrap [clip:rect(0_0_0_0)]", className)}
    {...props}
  />
);
