import React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "./lib/cn";
import { getDirection } from "../i18n";

// The tabs follow the direction of the language (they would stay left-to-right on their own)
export const Tabs = (props) => <TabsPrimitive.Root dir={getDirection()} {...props} />;

// Underlined tabs (item page: Details, Overview, Relations)
export const TabsList = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn("flex gap-5 border-0 border-b border-solid border-border", className)}
    {...props}
  />
));
TabsList.displayName = "TabsList";

export const TabsTrigger = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "-mb-px inline-flex h-[34px] cursor-pointer items-center gap-1.5 border-0 border-b-2 border-solid border-transparent bg-transparent p-0 font-sans text-sm text-muted outline-none hover:text-foreground focus-visible:text-foreground data-[state=active]:border-foreground data-[state=active]:font-medium data-[state=active]:text-foreground",
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = TabsPrimitive.Content;

// Segmented buttons (list views: "All users", segments)
export const SegmentButton = React.forwardRef(({ className, active, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-pressed={active ? "true" : "false"}
    className={cn(
      "inline-flex h-[26px] cursor-pointer items-center gap-1 rounded border border-solid px-2.5 font-sans text-sm font-medium",
      active
        ? "border-border-strong bg-fill text-foreground"
        : "border-transparent bg-transparent text-muted hover:bg-fill",
      className
    )}
    {...props}
  />
));
SegmentButton.displayName = "SegmentButton";

// Choice between a few exclusive options, as a compact segmented control (settings, forms)
// <SegmentedControl options={[{ value, label }]} value={…} onChange={value => …} aria-label="…" />
export const SegmentedControl = ({ options, value, onChange, className, fullWidth = false, ...props }) => (
  <div
    role="radiogroup"
    className={cn(
      "inline-flex h-8 items-center gap-0.5 rounded-md border border-solid border-border bg-fill p-0.5",
      fullWidth && "flex w-full",
      className
    )}
    {...props}
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={active ? "true" : "false"}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex h-full cursor-pointer items-center justify-center whitespace-nowrap rounded-[5px] border-0 px-2.5 font-sans text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            fullWidth && "flex-1",
            active
              ? "bg-background font-medium text-foreground shadow-segment dark:bg-active"
              : "bg-transparent text-muted hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);
