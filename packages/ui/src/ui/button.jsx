import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "./lib/cn";

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded font-sans font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "border-0 bg-primary text-primary-foreground hover:bg-primary-hover",
        secondary: "border border-solid border-border bg-background text-secondary hover:bg-hover",
        ghost: "border-0 bg-transparent text-secondary hover:bg-fill",
        danger: "border border-solid border-danger-border bg-background text-danger-text hover:bg-danger/5",
        // Confirmation of a destructive action
        dangerSolid: "border-0 bg-danger text-white hover:bg-danger/90",
      },
      size: {
        sm: "h-[26px] px-2.5 text-xs",
        md: "h-7 px-2.5 text-sm",
        lg: "h-8 px-3 text-sm",
        icon: "size-7 p-0",
        "icon-sm": "size-6 p-0",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  }
);

// <Button variant="primary" size="md"><Plus /> New user</Button>
export const Button = React.forwardRef(({ className, variant, size, asChild = false, type, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type || "button"}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});
Button.displayName = "Button";
