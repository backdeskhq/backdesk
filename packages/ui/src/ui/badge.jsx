import { cva } from "class-variance-authority";
import { cn } from "./lib/cn";

const badgeVariants = cva(
  "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-sm px-1.5 text-2xs font-medium",
  {
    variants: {
      variant: {
        neutral: "bg-fill text-secondary",
        primary: "bg-primary-soft text-primary-hover",
        // Summary of a JSON value, ids: "{…} 4 keys"
        code: "border border-solid border-border font-mono font-normal text-subtle",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export const Badge = ({ className, variant, ...props }) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props} />
);

// Counter next to a navigation item ("3")
export const CountBadge = ({ className, ...props }) => (
  <span
    className={cn("rounded-full bg-primary-soft px-1.5 text-2xs font-semibold leading-[18px] text-primary", className)}
    {...props}
  />
);

const statusColors = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  primary: "bg-primary",
  neutral: "bg-disabled",
};

// Status with a colored dot: <StatusDot tone="success">Active</StatusDot>
export const StatusDot = ({ tone = "neutral", className, children }) => (
  <span className={cn("inline-flex items-center gap-1.5 text-xs text-secondary", className)}>
    <span className={cn("size-[7px] rounded-full", statusColors[tone])} aria-hidden="true" />
    {children}
  </span>
);
