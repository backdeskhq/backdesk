import { cn } from "@/ui";

// Centered message for empty lists, errors, missing data: <EmptyState icon={Inbox} title="…" description="…" />
export const EmptyState = ({ icon: IconComp, title, description, children, className }) => (
  <div className={cn("flex flex-col items-center justify-center px-6 py-16 text-center", className)}>
    {IconComp && (
      <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-solid border-border bg-sidebar text-muted">
        <IconComp className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
    )}
    {title && <h2 className="text-md font-semibold text-foreground">{title}</h2>}
    {description && <div className="mt-1 max-w-[420px] text-sm text-subtle">{description}</div>}
    {children && <div className="mt-4 flex items-center gap-2">{children}</div>}
  </div>
);
