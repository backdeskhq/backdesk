import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "./lib/cn";
import { t } from "../i18n";

// Notifications of the app, stacked at the bottom right
// toast.success("Saved") / toast.error("…") / toast({ title, description, status, duration })
// useToast() returns the same function (same options as the Chakra toasts it replaces, "position" is ignored)
// <Toaster /> is mounted once at the root of the app (src/App.js)

let toasts = [];
let nextId = 1;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener(toasts));

const dismiss = (id) => {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
};

export const toast = (options) => {
  const opts = typeof options === "string" ? { description: options } : options || {};
  const id = nextId++;
  const item = {
    id,
    title: opts.title,
    description: opts.description,
    status: opts.status || "info",
    duration: opts.duration === undefined ? 5000 : opts.duration,
  };
  // The 4 latest only
  toasts = [...toasts, item].slice(-4);
  emit();
  if (item.duration !== null && item.duration > 0) {
    setTimeout(() => dismiss(id), item.duration);
  }
  return id;
};

toast.success = (description, duration) => toast({ description, status: "success", duration });
toast.error = (description, duration) => toast({ description, status: "error", duration: duration || 8000 });
toast.info = (description, duration) => toast({ description, status: "info", duration });
toast.dismiss = dismiss;

export const useToast = () => toast;

const icons = {
  success: { icon: CheckCircle2, className: "text-success" },
  error: { icon: AlertCircle, className: "text-danger-text" },
  warning: { icon: AlertCircle, className: "text-warning" },
  info: { icon: Info, className: "text-primary" },
};

export const Toaster = () => {
  const [list, setList] = React.useState(toasts);

  React.useEffect(() => {
    listeners.add(setList);
    return () => listeners.delete(setList);
  }, []);

  if (list.length === 0) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed bottom-4 end-4 z-[2000] flex w-[360px] max-w-[calc(100%-32px)] flex-col gap-2 max-sm:start-4 max-sm:w-auto"
      aria-live="polite"
    >
      {list.map((item) => {
        const { icon: IconComp, className } = icons[item.status] || icons.info;
        return (
          <div
            key={item.id}
            role={item.status === "error" ? "alert" : "status"}
            className="pointer-events-auto flex animate-pop-in items-start gap-2.5 rounded-lg border border-solid border-border-strong bg-background py-2.5 ps-3 pe-2 shadow-popover"
          >
            <IconComp className={cn("mt-0.5 size-4 shrink-0", className)} aria-hidden="true" />
            <div className="min-w-0 flex-1 text-sm text-foreground [overflow-wrap:anywhere] [&_li]:ms-4 [&_ul]:m-0 [&_ul]:p-0">
              {item.title && <div className="font-medium">{item.title}</div>}
              {item.description && <div className={cn(item.title && "text-muted")}>{item.description}</div>}
            </div>
            <button
              type="button"
              aria-label={t("Dismiss")}
              onClick={() => dismiss(item.id)}
              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-muted hover:bg-fill hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
