import React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "./lib/cn";
import { getDirection } from "../i18n";

const contentClassName =
  "z-[1500] min-w-[200px] animate-pop-in rounded-lg border border-solid border-border-strong bg-background p-1 shadow-popover outline-none";
const itemClassName =
  "flex h-[30px] cursor-pointer select-none items-center gap-2 rounded-[5px] px-2 text-sm text-foreground outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-fill data-[disabled]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted";

// The menu follows the direction of the language (it would stay left-to-right on its own)
export const DropdownMenu = (props) => <DropdownMenuPrimitive.Root dir={getDirection()} {...props} />;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuGroup = DropdownMenuPrimitive.Group;

export const DropdownMenuContent = React.forwardRef(({ className, sideOffset = 6, align = "start", ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      align={align}
      className={cn(contentClassName, className)}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
));
DropdownMenuContent.displayName = "DropdownMenuContent";

export const DropdownMenuItem = React.forwardRef(({ className, tone, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(itemClassName, tone === "danger" && "text-danger-text [&_svg]:text-danger-text", className)}
    {...props}
  />
));
DropdownMenuItem.displayName = "DropdownMenuItem";

export const DropdownMenuLabel = ({ className, ...props }) => (
  <DropdownMenuPrimitive.Label
    className={cn("px-2 pb-1 pt-1.5 text-2xs font-medium text-muted", className)}
    {...props}
  />
);

export const DropdownMenuSeparator = ({ className, ...props }) => (
  <DropdownMenuPrimitive.Separator className={cn("my-1 h-px bg-border", className)} {...props} />
);

// Submenu: <DropdownMenuSub><DropdownMenuSubTrigger>…</DropdownMenuSubTrigger><DropdownMenuSubContent>…
export const DropdownMenuSub = DropdownMenuPrimitive.Sub;

export const DropdownMenuSubTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.SubTrigger
    ref={ref}
    className={cn(itemClassName, "data-[state=open]:bg-fill", className)}
    {...props}
  >
    {children}
    <ChevronRight className="ms-auto rtl:rotate-180" aria-hidden="true" />
  </DropdownMenuPrimitive.SubTrigger>
));
DropdownMenuSubTrigger.displayName = "DropdownMenuSubTrigger";

export const DropdownMenuSubContent = React.forwardRef(({ className, sideOffset = 6, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.SubContent
      ref={ref}
      sideOffset={sideOffset}
      className={cn(contentClassName, "min-w-[160px]", className)}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
));
DropdownMenuSubContent.displayName = "DropdownMenuSubContent";

// Exclusive choice in a menu, checked item marked on the right: <DropdownMenuRadioGroup value onValueChange>
export const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

export const DropdownMenuRadioItem = React.forwardRef(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem ref={ref} className={cn(itemClassName, className)} {...props}>
    {children}
    <DropdownMenuPrimitive.ItemIndicator className="ms-auto flex">
      <Check className="!text-foreground" aria-hidden="true" />
    </DropdownMenuPrimitive.ItemIndicator>
  </DropdownMenuPrimitive.RadioItem>
));
DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";
