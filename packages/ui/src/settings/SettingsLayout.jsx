import { MoreHorizontal } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@/ui";
import { t } from "@/i18n";

// Layout of the settings pages: centered column, title, description and actions, then sections

export const SettingsPage = ({ title, description, actions, back, children }) => (
  <div className="h-full min-w-0 flex-1 overflow-auto bg-background">
    <div className="mx-auto w-full max-w-[860px] px-8 pb-16 pt-12 max-lg:pt-16 max-sm:px-4">
      {back}
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-[240px] flex-1">
          <h1 className="m-0 text-xl font-semibold tracking-[-0.01em] text-foreground">{title}</h1>
          {description && <p className="m-0 mt-1.5 text-sm leading-5 text-subtle">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <div className="mt-7">{children}</div>
    </div>
  </div>
);

// Titled block of a settings page. aside: the title on the left of the content on large screens
export const SettingsSection = ({ title, description, aside, danger, children, className }) => (
  <section
    className={cn(
      "border-0 border-t border-solid border-border py-7 first:border-t-0 first:pt-0",
      aside && "grid grid-cols-[240px_minmax(0,1fr)] gap-8 max-md:grid-cols-1 max-md:gap-3",
      className
    )}
  >
    {(title || description) && (
      <div className={cn(!aside && "mb-4")}>
        {title && (
          <h2 className={cn("m-0 text-sm font-semibold", danger ? "text-danger-text" : "text-foreground")}>{title}</h2>
        )}
        {description && <p className="m-0 mt-1 text-sm leading-5 text-subtle">{description}</p>}
      </div>
    )}
    <div className="min-w-0">{children}</div>
  </section>
);

// Framed table of a settings page. columns: [{ label, className }]
export const SettingsTable = ({ columns, children, empty }) => (
  <div className="overflow-x-auto rounded-lg border border-solid border-border">
    <table className="w-full min-w-[560px] border-collapse text-sm">
      <thead>
        <tr className="h-[34px] bg-sidebar text-start text-xs text-muted">
          {columns.map((column, key) => (
            <th
              key={key}
              scope="col"
              className={cn(
                "border-0 border-b border-solid border-border px-3 py-0 align-middle font-medium first:ps-4 last:pe-4",
                column.className
              )}
            >
              {column.srOnly ? <span className="sr-only">{column.label}</span> : column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
    {empty}
  </div>
);

export const SettingsRow = ({ children, onClick }) => (
  <tr
    className={cn(
      "h-[52px] [&>td]:border-0 [&>td]:border-b [&>td]:border-solid [&>td]:border-fill [&:last-child>td]:border-b-0",
      onClick && "cursor-pointer hover:bg-hover"
    )}
    onClick={onClick}
  >
    {children}
  </tr>
);

export const SettingsCell = ({ className, children, ...props }) => (
  <td className={cn("px-3 py-0 align-middle first:ps-4 last:pe-4", className)} {...props}>
    {children}
  </td>
);

// "…" menu of a row. items: [{ label, icon, onSelect, danger }]
export const RowMenu = ({ items, label }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button
        type="button"
        aria-label={label || t("Actions")}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex size-7 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-muted hover:bg-fill hover:text-foreground data-[state=open]:bg-fill"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-[180px]">
      {items.map((item) => {
        const IconComp = item.icon;
        return (
          <DropdownMenuItem key={item.label} tone={item.danger ? "danger" : undefined} onSelect={item.onSelect}>
            {IconComp && <IconComp aria-hidden="true" />}
            {item.label}
          </DropdownMenuItem>
        );
      })}
    </DropdownMenuContent>
  </DropdownMenu>
);

// Loading placeholder of a settings page
export const SettingsSkeleton = ({ rows = 3 }) => (
  <div className="flex flex-col gap-3" aria-busy="true" aria-label={t("Loading")}>
    {Array.from({ length: rows }).map((_, key) => (
      <div key={key} className="h-11 animate-pulse rounded-md bg-fill" />
    ))}
  </div>
);
