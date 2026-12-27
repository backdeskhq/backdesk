import React from "react";
import { cva } from "class-variance-authority";
import { cn } from "./lib/cn";

const inputVariants = cva(
  "w-full min-w-0 appearance-none rounded border border-solid bg-background px-2.5 py-0 font-sans text-sm font-normal text-foreground shadow-none outline-none transition-shadow placeholder:text-muted focus:border-primary focus:ring-[3px] focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-sidebar disabled:text-muted aria-[invalid=true]:border-danger",
  {
    variants: {
      size: {
        sm: "h-7",
        md: "h-8",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
);

// Plain text input of the design system
export const Input = React.forwardRef(({ className, size, type = "text", invalid, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    aria-invalid={invalid ? "true" : undefined}
    className={cn(inputVariants({ size }), "border-border-strong", className)}
    {...props}
  />
));
Input.displayName = "Input";

// Input with an icon on the left (search bars)
export const InputWithIcon = React.forwardRef(
  ({ icon: IconComp, className, inputClassName, size = "sm", ...props }, ref) => (
    <label
      className={cn(
        "flex items-center gap-1.5 rounded border border-solid border-border bg-background px-2 text-muted focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/15",
        size === "sm" ? "h-7" : "h-8",
        className
      )}
    >
      {IconComp && <IconComp className="size-3.5 shrink-0" aria-hidden="true" />}
      <input
        ref={ref}
        className={cn(
          "h-full min-w-0 flex-1 appearance-none rounded-none border-0 bg-transparent p-0 font-sans text-sm font-normal text-foreground shadow-none outline-none placeholder:text-muted",
          inputClassName
        )}
        {...props}
      />
    </label>
  )
);
InputWithIcon.displayName = "InputWithIcon";

export const Label = ({ className, ...props }) => (
  <label className={cn("flex flex-col gap-1.5 text-xs font-medium text-secondary", className)} {...props} />
);

export const FieldError = ({ className, ...props }) => (
  <span className={cn("text-xs font-normal text-danger-text", className)} {...props} />
);
