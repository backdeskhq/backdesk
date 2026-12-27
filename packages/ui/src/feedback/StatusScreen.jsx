import { cn } from "@/ui";

// Screen shown instead of a page (master password, server unreachable, access refused…)
// fullScreen: the whole window (no app shell around), else the content area of the page
const tones = {
  danger: "bg-danger/10 text-danger-text",
  warning: "bg-warning/15 text-warning",
  primary: "bg-primary-soft text-primary",
};

export const StatusScreen = ({ icon: IconComp, tone = "danger", title, children, actions, onSubmit, fullScreen }) => {
  const Card = onSubmit ? "form" : "div";
  return (
    <div
      className={cn(
        "flex items-center justify-center bg-sidebar p-6",
        fullScreen ? "fixed inset-0 z-[11]" : "h-full min-w-0 flex-1"
      )}
    >
      <Card
        onSubmit={onSubmit}
        className="w-full max-w-[420px] rounded-xl border border-solid border-border bg-background p-6 shadow-popover"
      >
        {IconComp && (
          <span className={cn("mb-4 flex size-10 items-center justify-center rounded-full", tones[tone])}>
            <IconComp className="size-5" aria-hidden="true" />
          </span>
        )}
        {title && <h1 className="m-0 text-md font-semibold text-foreground">{title}</h1>}
        <div className="mt-1.5 text-sm text-subtle [&_b]:font-medium [&_b]:text-foreground [&_p]:m-0 [&_p+p]:mt-2">
          {children}
        </div>
        {actions && <div className="mt-5 flex flex-wrap items-center justify-end gap-2">{actions}</div>}
      </Card>
    </div>
  );
};

// Error detail inside a status screen
export const StatusError = ({ children }) =>
  children ? (
    <div className="mt-3 rounded-md border border-solid border-danger-border bg-danger/5 px-3 py-2 text-sm text-danger-text [overflow-wrap:anywhere]">
      {children}
    </div>
  ) : null;
