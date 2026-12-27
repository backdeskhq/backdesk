import React from "react";
import { createRoot } from "react-dom/client";
import { AlertTriangle } from "lucide-react";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui";

// Confirmation dialog of the app, opened by src/helpers/confirm.js
const ConfirmDialog = ({ title, message, confirmLabel, cancelLabel, isDanger, onResult }) => {
  const [open, setOpen] = React.useState(true);
  const answer = (value) => {
    setOpen(false);
    onResult(value);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && answer(false)}>
      <DialogContent showClose={false} className="max-w-[420px]" role="alertdialog">
        <DialogHeader className="flex gap-3">
          {isDanger && (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger-text">
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="whitespace-pre-line">{message}</DialogDescription>
          </div>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={() => answer(false)}>{cancelLabel}</Button>
          <Button variant={isDanger ? "dangerSolid" : "primary"} autoFocus onClick={() => answer(true)}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Renders the dialog in its own root and resolves with the answer (true / false)
export const openConfirmDialog = (options) =>
  new Promise((resolve) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onResult = (value) => {
      resolve(value);
      // Let the closing animation play before removing the dialog
      setTimeout(() => {
        root.unmount();
        container.remove();
      }, 200);
    };
    root.render(<ConfirmDialog {...options} onResult={onResult} />);
  });
