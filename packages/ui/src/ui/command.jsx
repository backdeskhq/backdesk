import React from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "./dialog";
import { Kbd, VisuallyHidden } from "./misc";
import { cn } from "./lib/cn";
import { t } from "../i18n";

export const Command = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive ref={ref} className={cn("flex flex-col overflow-hidden", className)} {...props} />
));
Command.displayName = "Command";

// The ⌘K palette: a dialog at the top of the screen holding a Command
export const CommandDialog = ({ open, onOpenChange, children, label, ...props }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent position="top" showClose={false} className="max-w-[640px] overflow-hidden">
      <VisuallyHidden>
        <DialogTitle>{label || t("Command palette")}</DialogTitle>
      </VisuallyHidden>
      <Command loop {...props}>
        {children}
      </Command>
    </DialogContent>
  </Dialog>
);

export const CommandInput = React.forwardRef(({ className, ...props }, ref) => (
  <div className="flex h-[52px] items-center gap-2.5 border-0 border-b border-solid border-border px-4">
    <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
    <CommandPrimitive.Input
      ref={ref}
      className={cn(
        "h-full min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 font-sans text-[15px] font-normal text-foreground shadow-none outline-none placeholder:text-muted",
        className
      )}
      {...props}
    />
    <Kbd>esc</Kbd>
  </div>
));
CommandInput.displayName = "CommandInput";

export const CommandList = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.List ref={ref} className={cn("max-h-[420px] overflow-y-auto p-1.5", className)} {...props} />
));
CommandList.displayName = "CommandList";

export const CommandEmpty = (props) => (
  <CommandPrimitive.Empty className="px-3 py-6 text-center text-sm text-muted" {...props} />
);

export const CommandGroup = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={cn(
      "[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:text-2xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted",
      className
    )}
    {...props}
  />
));
CommandGroup.displayName = "CommandGroup";

export const CommandItem = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(
      "flex h-9 cursor-pointer select-none items-center gap-2.5 rounded-[7px] px-2.5 text-sm text-foreground outline-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-fill data-[disabled=true]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted",
      className
    )}
    {...props}
  />
));
CommandItem.displayName = "CommandItem";

export const CommandShortcut = ({ className, ...props }) => (
  <span className={cn("ms-auto text-xs text-muted", className)} {...props} />
);

export const CommandFooter = ({ className, ...props }) => (
  <div
    className={cn(
      "flex h-9 items-center gap-4 border-0 border-t border-solid border-border bg-sidebar px-4 text-xs text-muted",
      className
    )}
    {...props}
  />
);
