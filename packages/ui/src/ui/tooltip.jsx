import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "./lib/cn";

export const TooltipProvider = ({ delayDuration = 300, ...props }) => (
  <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />
);

// <Tooltip label="Copy the ID"><button>…</button></Tooltip>
// Self-contained: it brings its own provider, no app-wide TooltipProvider is needed
export const Tooltip = ({ label, side = "top", delayDuration = 300, children, ...props }) => {
  if (!label) {
    return children;
  }
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration}>
      <TooltipPrimitive.Root {...props}>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            className={cn(
              "z-[1500] animate-fade-in rounded-md bg-inverse px-2 py-1 text-xs font-medium text-inverse-foreground shadow-popover"
            )}
          >
            {label}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
};
