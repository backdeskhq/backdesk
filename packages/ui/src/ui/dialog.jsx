import React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "./lib/cn";
import { t } from "../i18n";

export const Dialog = DialogPrimitive.Root;

// Tells the components rendered in a dialog that they are in it (the selects keep their menu inside the dialog,
// a menu rendered outside would not be clickable)
export const InDialogContext = React.createContext(false);
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

// Escape in an open select (react-select) closes its menu, not the dialog
const isInOpenSelect = (element) =>
  !!element?.closest?.(".am-select__control") && element.getAttribute("aria-expanded") === "true";

// position "center" for forms and confirmations, "top" for the command palette
export const DialogContent = React.forwardRef(
  (
    { className, children, position = "center", showClose = true, overlayClassName, onEscapeKeyDown, ...props },
    ref
  ) => (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn("fixed inset-0 z-[1400] animate-fade-in bg-overlay/30", overlayClassName)}
      />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          // Centered with margins (no transform: the fixed menus of the selects are positioned on the window)
          "fixed z-[1400] h-fit w-[calc(100%-32px)] max-w-[480px] animate-pop-in rounded-xl border border-solid border-border-strong bg-background shadow-dialog outline-none",
          position === "top" ? "inset-x-0 top-[120px] mx-auto" : "inset-0 m-auto",
          className
        )}
        onEscapeKeyDown={(event) => {
          if (isInOpenSelect(document.activeElement)) {
            event.preventDefault();
          }
          onEscapeKeyDown?.(event);
        }}
        {...props}
      >
        <InDialogContext.Provider value={true}>{children}</InDialogContext.Provider>
        {showClose && (
          <DialogPrimitive.Close
            aria-label={t("Close")}
            className="absolute end-3 top-3 inline-flex size-7 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-muted hover:bg-fill"
          >
            <X className="size-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
);
DialogContent.displayName = "DialogContent";

export const DialogHeader = ({ className, ...props }) => <div className={cn("px-5 pb-2 pt-5", className)} {...props} />;

export const DialogTitle = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn("m-0 text-md font-semibold text-foreground", className)} {...props} />
));
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn("m-0 mt-1 text-sm text-subtle", className)} {...props} />
));
DialogDescription.displayName = "DialogDescription";

export const DialogBody = ({ className, ...props }) => <div className={cn("px-5 py-3", className)} {...props} />;

export const DialogFooter = ({ className, ...props }) => (
  <div className={cn("flex items-center justify-end gap-2 px-5 pb-5 pt-3", className)} {...props} />
);
