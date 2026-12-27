import { cn } from "@/ui";

// Frame of the widgets of the dashboards and of the overview pages (src/dashboard/Grid.jsx)

// Card of a widget. flush: no padding (the content goes to the edges, as a list does)
export const WidgetCard = ({ flush, className, children }) => (
  <div
    className={cn(
      "relative flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-solid border-border bg-background",
      !flush && "px-4 py-3.5",
      className
    )}
  >
    {children}
  </div>
);

// Title of a widget. kpi: small muted label above a big number (single value, objective)
export const WidgetHeader = ({ title, description, kpi, flush, children }) => {
  if (!title && !description && !children) {
    return null;
  }
  return (
    <div
      className={cn(
        "flex min-h-5 shrink-0 items-center gap-2",
        flush && "border-0 border-b border-solid border-border px-4 py-2.5"
      )}
    >
      <div className="flex min-w-0 flex-1 items-baseline gap-2">
        {title && (
          <h2
            className={cn(
              "m-0 truncate",
              kpi ? "text-xs font-medium text-muted" : "text-sm font-semibold text-foreground"
            )}
          >
            {title}
          </h2>
        )}
        {description && <span className="truncate text-xs text-muted">{description}</span>}
      </div>
      {children}
    </div>
  );
};
