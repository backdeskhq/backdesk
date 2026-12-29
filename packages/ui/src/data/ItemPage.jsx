import React from "react";
import { Check, ChevronDown, Copy, Loader2, MessageSquare, Trash2 } from "lucide-react";
import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  cn,
} from "@/ui";
import { Page } from "../layout/PageHeader";
import { t } from "@/i18n";


// Building blocks of the item page (src/data/DataItem.js)

// Root of the page
export const ItemPage = ({ children }) => <Page>{children}</Page>;

// Content of the page under the header: the scrolling main column and the activity column
export const ItemColumns = ({ children }) => <div className="flex min-h-0 flex-1">{children}</div>;

// Scrolling main column. The "am-item-scroll" class is its marker for the scripts that need the scroll parent
export const ItemBody = ({ children }) => (
  <div className="am-item-scroll min-h-0 min-w-0 flex-1 overflow-auto">
    <div className="px-10 pb-10 pt-7 max-lg:px-4 max-lg:pt-5">{children}</div>
  </div>
);

// Activity of the item: a column on the right on large screens (open/closed choice remembered),
// an "Activity" tab on smaller ones
const WIDE_QUERY = "(min-width: 1280px)";
const ACTIVITY_PREF_KEY = "am_item_activity";

const readActivityPref = () => {
  try {
    return window.localStorage.getItem(ACTIVITY_PREF_KEY) !== "closed";
  } catch (e) {
    return true;
  }
};

const storeActivityPref = (open) => {
  try {
    window.localStorage.setItem(ACTIVITY_PREF_KEY, open ? "open" : "closed");
  } catch (e) {
    // Private mode: the choice is just not remembered
  }
};

// forceOpen: column opened whatever the remembered choice (links to the "collaboration" section)
export const useActivityPanel = (forceOpen = false) => {
  const getIsWide = () => !!window.matchMedia && window.matchMedia(WIDE_QUERY).matches;
  const [isWide, setIsWide] = React.useState(getIsWide);
  const [open, setOpen] = React.useState(() => forceOpen || readActivityPref());

  React.useEffect(() => {
    if (!window.matchMedia) {
      return undefined;
    }
    const query = window.matchMedia(WIDE_QUERY);
    const onChange = () => setIsWide(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const change = (value) => {
    setOpen(value);
    storeActivityPref(value);
  };

  return {
    isWide,
    columnVisible: isWide && open,
    toggle: () => change(!open),
    close: () => change(false),
  };
};

// Header button of the large screens: shows / hides the activity column
export const ActivityToggle = ({ active, onClick }) => (
  <Tooltip label={active ? t("Hide the activity") : t("Show the activity")}>
    <Button aria-pressed={active ? "true" : "false"} onClick={onClick} className={cn(active && "bg-fill")}>
      <MessageSquare aria-hidden="true" />
      {t("Activity")}
    </Button>
  </Tooltip>
);

const CopyId = ({ id }) => {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timeout = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timeout);
  }, [copied]);

  const copy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(String(id)).then(() => setCopied(true));
    }
  };

  return (
    <Tooltip label={copied ? t("Copied") : t("Copy the ID")} open={copied || undefined}>
      <button
        type="button"
        onClick={copy}
        className="mt-0.5 inline-flex max-w-full cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 font-mono text-xs text-muted hover:text-foreground"
      >
        <span className="truncate">{id}</span>
        {copied ? (
          <Check className="size-3 shrink-0 text-success" aria-hidden="true" />
        ) : (
          <Copy className="size-3 shrink-0" aria-hidden="true" />
        )}
      </button>
    </Tooltip>
  );
};

// Avatar, title and copyable ID of the item. title: null when the item has no human title
export const ItemTitle = ({ title, id, fallbackName }) => {
  const hasTitle = !!title && String(title) !== String(id);
  return (
    <div className="mb-5 flex min-w-0 items-center gap-3">
      <Avatar name={hasTitle ? String(title) : fallbackName} size="lg" />
      <div className="min-w-0">
        <h2 className="m-0 truncate text-xl font-semibold tracking-[-0.01em] text-foreground">
          {hasTitle ? title : fallbackName}
        </h2>
        {typeof id !== "undefined" && id !== null && <CopyId id={id} />}
      </div>
    </div>
  );
};

// Underlined tabs. tabs: [{ value, label, count? }]
export const ItemTabs = ({ value, onChange, tabs, disabled }) => (
  <Tabs value={value} onValueChange={onChange} activationMode="manual">
    <TabsList aria-label={t("Item sections")} className="mb-6 overflow-x-auto">
      {tabs.map((tab) => (
        <TabsTrigger key={tab.value} value={tab.value} disabled={disabled} className="shrink-0 disabled:opacity-50">
          {tab.label}
          {typeof tab.count === "number" && tab.count > 0 && (
            <span className="rounded-full bg-fill px-1.5 text-2xs font-medium leading-[18px] text-secondary">
              {tab.count}
            </span>
          )}
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);

// Width of the content of a tab: fields are easier to read on a limited width
export const ItemSection = ({ narrow, children }) => (
  <section className={cn("min-w-0", narrow && "max-w-[900px]")}>{children}</section>
);

// "Actions" menu of the item. actions: [{ code, label, type, action }]
export const ItemActionsMenu = ({ actions = [], loading, disabled }) => {
  const isDisabled = disabled || loading || actions.length === 0;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={isDisabled}>
        <Button disabled={isDisabled}>
          {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t("Actions")}
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action, key) =>
          action.type === "separator" ? (
            <DropdownMenuSeparator key={key} />
          ) : (
            <DropdownMenuItem key={key} tone={action.code === "delete" ? "danger" : undefined} onSelect={action.action}>
              {action.code === "delete" && <Trash2 aria-hidden="true" />}
              {action.label}
            </DropdownMenuItem>
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// Linked models of the item, as a sidebar on the left of the list (Relations tab). items: [{ value, label, hint }]
// A model linked by several fields shows the field next to its name
export const RelationsNav = ({ items, value, onChange }) => {
  const isAmbiguous = (label) => items.filter((item) => item.label === label).length > 1;
  return (
    <nav aria-label={t("Relations")} className="sticky top-0 flex w-[200px] shrink-0 flex-col gap-px self-start">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <Tooltip key={item.value} label={item.hint ? t("Linked by the “{field}” field", { field: item.hint }) : null}
            side="right"
          >
            <button
              type="button"
              onClick={() => onChange(item.value)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded border-0 bg-transparent px-2 text-start font-sans text-sm font-medium",
                active ? "bg-active text-foreground" : "text-secondary hover:bg-fill hover:text-foreground"
              )}
            >
              <span className="min-w-0 truncate">{item.label}</span>
              {item.hint && isAmbiguous(item.label) && (
                <span className="min-w-0 shrink truncate text-xs font-normal text-subtle">{item.hint}</span>
              )}
            </button>
          </Tooltip>
        );
      })}
    </nav>
  );
};

// Relations tab: the sidebar of the linked models and the list of the linked items side by side
export const RelationsLayout = ({ children }) => <div className="flex items-start gap-6">{children}</div>;

// Frame of the list of the linked items (Relations tab)
export const RelationsCard = ({ children }) => (
  <div className="min-w-0 flex-1 overflow-hidden rounded-lg border border-solid border-border">{children}</div>
);

// Overview grid: light background around the widget cards
export const OverviewArea = ({ children }) => (
  <div className="flex min-h-[400px] flex-1 rounded-lg bg-sidebar">{children}</div>
);

// Loading state of the item page
export const ItemSkeleton = () => (
  <div aria-busy="true" aria-label={t("Loading")}>
    <div className="mb-5 flex items-center gap-3">
      <div className="size-9 animate-pulse rounded-full bg-fill" />
      <div>
        <div className="h-4 w-48 animate-pulse rounded-sm bg-fill" />
        <div className="mt-2 h-3 w-32 animate-pulse rounded-sm bg-fill" />
      </div>
    </div>
    <div className="mb-6 h-[34px] border-0 border-b border-solid border-border" />
    <div className="max-w-[900px]">
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <div
          key={row}
          className="grid grid-cols-[180px_minmax(0,1fr)] gap-4 border-0 border-b border-solid border-fill py-3"
        >
          <div className="h-3 w-20 animate-pulse rounded-sm bg-fill" />
          <div className="h-3 animate-pulse rounded-sm bg-fill" style={{ width: `${120 + ((row * 37) % 5) * 40}px` }} />
        </div>
      ))}
    </div>
  </div>
);
