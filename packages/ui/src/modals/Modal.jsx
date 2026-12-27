import { Dialog, DialogContent, DialogDescription, DialogTitle, cn } from "@/ui";

// Modal of the app: title, scrolling body, footer with the buttons
// <Modal title="…" onClose={…} footer={<Button …/>} onSubmit={…}>…</Modal>
// onSubmit: the modal is a form (Enter submits it)
const sizes = {
  sm: "max-w-[420px]",
  md: "max-w-[520px]",
  lg: "max-w-[720px]",
  xl: "max-w-[840px]",
};

export const Modal = ({ title, description, onClose, onSubmit, footer, size = "md", bodyClassName, children }) => {
  const Wrapper = onSubmit ? "form" : "div";
  return (
    <Dialog open onOpenChange={(open) => !open && onClose && onClose()}>
      <DialogContent
        className={cn("flex max-h-[85vh] flex-col", sizes[size])}
        onOpenAutoFocus={(event) => {
          // Forms: focus the first field instead of the first button
          const field = event.currentTarget.querySelector("input:not([type=hidden]):not([disabled]), textarea");
          if (field) {
            event.preventDefault();
            field.focus();
          }
        }}
      >
        <Wrapper
          className="flex min-h-0 flex-1 flex-col"
          {...(onSubmit ? { onSubmit, autoComplete: "off", noValidate: false } : {})}
        >
          <div className="shrink-0 px-5 pb-3 pr-12 pt-5">
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : (
              <DialogDescription className="sr-only">{title}</DialogDescription>
            )}
          </div>
          <div className={cn("min-h-0 flex-1 overflow-auto px-5 py-2", bodyClassName)}>{children}</div>
          {footer && (
            <div className="flex shrink-0 items-center gap-2 border-0 border-t border-solid border-border px-5 py-3">
              {footer}
            </div>
          )}
        </Wrapper>
      </DialogContent>
    </Dialog>
  );
};

// Error message at the top of a modal body
export const ModalError = ({ children }) =>
  children ? (
    <div
      role="alert"
      className="mb-3 rounded-md border border-solid border-danger-border bg-danger/5 px-3 py-2 text-sm text-danger-text"
    >
      {children}
    </div>
  ) : null;

// Label + control of a form
export const FormRow = ({ label, hint, htmlFor, children, className }) => (
  <div className={cn("flex flex-col gap-1.5", className)}>
    {label && (
      <label htmlFor={htmlFor} className="text-xs font-medium text-secondary">
        {label}
      </label>
    )}
    {children}
    {hint && <div className="text-xs text-muted">{hint}</div>}
  </div>
);

// Pushes the next buttons of a footer to the right
export const Spacer = () => <div className="flex-1" />;
