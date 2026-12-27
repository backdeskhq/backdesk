import { cn } from "@/ui";

// Scrolling area of a dashboard, under the page header: light background around the widget cards
export const DashboardBody = ({ className, children }) => (
  <div className={cn("flex min-h-0 flex-1 overflow-auto bg-sidebar", className)}>{children}</div>
);
