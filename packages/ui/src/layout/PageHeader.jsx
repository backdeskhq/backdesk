import { useNavigate } from "react-router";
import { cn } from "@/ui";
import { appHref } from "../helpers/runtime";
import { t } from "@/i18n";

// Breadcrumb link: client side navigation, cmd/ctrl click still opens a new tab
const CrumbLink = ({ to, children }) => {
  const navigate = useNavigate();
  const onClick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };
  return (
    <a
      href={appHref(to)}
      onClick={onClick}
      className="truncate text-muted no-underline hover:text-foreground hover:no-underline"
    >
      {children}
    </a>
  );
};

// Top bar of every screen: breadcrumb on the left, actions on the right
// crumbs: [{ label, to? }], the last one is the page title
export const PageHeader = ({ crumbs = [], children, className }) => {
  const parents = crumbs.slice(0, -1);
  const current = crumbs[crumbs.length - 1];

  return (
    <header
      className={cn(
        "flex h-12 shrink-0 items-center gap-2 border-0 border-b border-solid border-border bg-background px-5 max-lg:ps-14",
        className
      )}
    >
      <nav aria-label={t("Breadcrumb")} className="flex min-w-0 items-center gap-2">
        {parents.map((crumb, index) => (
          <span key={index} className="flex min-w-0 shrink items-center gap-2 max-md:hidden">
            {crumb.to ? (
              <CrumbLink to={crumb.to}>{crumb.label}</CrumbLink>
            ) : (
              <span className="text-muted">{crumb.label}</span>
            )}
            <span aria-hidden="true" className="text-disabled">
              /
            </span>
          </span>
        ))}
        {current && <h1 className="m-0 truncate text-sm font-semibold text-foreground">{current.label}</h1>}
      </nav>
      <div className="flex-1" />
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </header>
  );
};

// Scrolling content of a page, under the header
export const PageBody = ({ className, children }) => (
  <div className={cn("min-h-0 flex-1 overflow-auto", className)}>{children}</div>
);

// Root of a page: full height column, the content area scrolls
export const Page = ({ className, children }) => (
  <div className={cn("flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background", className)}>
    {children}
  </div>
);
