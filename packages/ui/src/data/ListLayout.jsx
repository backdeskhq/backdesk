import { cn } from "@/ui";

// Layout of a data list
// - full page (model list) and dashboard widget: the table scrolls between the toolbar and the footer
// - embedded (relations of an item): natural height, horizontal scroll only
const ListLayout = ({ embedded = false, toolbar, footer, overlay, children }) => (
  <div className={cn("relative flex flex-col", !embedded && "min-h-0 flex-1")}>
    {toolbar}
    <div className={cn(embedded ? "overflow-x-auto" : "min-h-0 flex-1 overflow-auto")}>{children}</div>
    {footer}
    {overlay}
  </div>
);

export default ListLayout;
