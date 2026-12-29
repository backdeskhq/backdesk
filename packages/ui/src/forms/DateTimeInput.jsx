import React from "react";
import moment from "moment";
import { CalendarDays, X } from "lucide-react";
import { Button, Calendar, Input, Popover, PopoverContent, PopoverTrigger, cn } from "@/ui";
import { t } from "@/i18n";

// Date (and time) picker: a field that opens a calendar, with the time under it
// value: Date, moment, ISO string or null; onChange receives a moment (or null when emptied)
// Shown in the language of the interface ("04 Sep 2026, 20:30", "4 sept. 2026, 20:30"): the format
// itself is a translated text

const DateTimeInput = ({
  value,
  onChange,
  withTime = true,
  required,
  placeholder,
  className,
  autoFocus,
  disabled,
  ...props
}) => {
  // autoFocus (a filter whose field was just chosen): the calendar opens right away
  const [open, setOpen] = React.useState(!!autoFocus);
  const date = value ? moment(value) : null;
  const current = date && date.isValid() ? date : null;
  const [month, setMonth] = React.useState(() => (current ? current.toDate() : new Date()));

  // The calendar opens on the month of the value
  const changeOpen = (next) => {
    if (next) {
      setMonth(current ? current.toDate() : new Date());
    }
    setOpen(next);
  };

  // A day keeps the time already chosen (midnight otherwise); without time, choosing a day closes the calendar
  const selectDay = (day) => {
    if (!day) {
      return;
    }
    const next = moment(day).startOf("day");
    if (withTime && current) {
      next.set({ hour: current.hour(), minute: current.minute() });
    }
    onChange(next);
    if (!withTime) {
      setOpen(false);
    }
  };

  const changeTime = (e) => {
    const [hour, minute] = e.target.value.split(":").map(Number);
    if (Number.isNaN(hour) || Number.isNaN(minute)) {
      return;
    }
    onChange((current ? current.clone() : moment().startOf("day")).set({ hour, minute, second: 0, millisecond: 0 }));
  };

  const setNow = () => {
    const now = withTime ? moment().set({ second: 0, millisecond: 0 }) : moment().startOf("day");
    onChange(now);
    setMonth(now.toDate());
    if (!withTime) {
      setOpen(false);
    }
  };

  const clear = () => {
    onChange(null);
    setOpen(false);
  };

  const clearable = !required && !!current && !disabled;

  return (
    <div className={cn("group relative w-full min-w-0", className)}>
      {/* Required: an empty hidden input stops the submit of the form, with the message of the browser */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={current ? current.toISOString() : ""}
          onChange={() => {}}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
        />
      )}
      <Popover open={open} onOpenChange={changeOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            autoFocus={autoFocus}
            aria-required={required || undefined}
            className={cn(
              "flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded border border-solid border-border-strong bg-background px-2.5 text-start font-sans text-sm text-foreground outline-none transition-shadow focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-sidebar disabled:text-muted data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-primary/15",
              clearable && "pe-7"
            )}
            {...props}
          >
            <CalendarDays className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
            <span className={cn("min-w-0 flex-1 truncate tabular-nums", !current && "text-muted")}>
              {current
                ? current.format(withTime ? t("DD MMM YYYY, HH:mm") : t("DD MMM YYYY"))
                : placeholder || (withTime ? t("Pick a date and time") : t("Pick a date"))}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-2"
          // The calendar focuses the chosen day itself
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Calendar
            mode="single"
            selected={current ? current.toDate() : undefined}
            onSelect={selectDay}
            month={month}
            onMonthChange={setMonth}
            // A click on the chosen day keeps it (Clear empties the field)
            required
            autoFocus
          />
          {withTime && (
            <label className="mt-2 flex items-center justify-between gap-2 border-0 border-t border-solid border-border px-1 pt-2">
              <span className="text-sm text-secondary">{t("Time")}</span>
              <Input
                type="time"
                size="sm"
                value={current ? current.format("HH:mm") : ""}
                onChange={changeTime}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setOpen(false);
                  }
                }}
                className="w-[96px] tabular-nums [&::-webkit-calendar-picker-indicator]:hidden"
              />
            </label>
          )}
          <div className="mt-2 flex items-center justify-between gap-2 border-0 border-t border-solid border-border px-0.5 pt-2">
            <Button variant="ghost" size="sm" onClick={setNow}>
              {withTime ? t("Now") : t("Today")}
            </Button>
            {!required && current && (
              <Button variant="ghost" size="sm" onClick={clear}>
                {t("Clear")}
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {clearable && (
        <button
          type="button"
          aria-label={t("Clear the date")}
          onClick={() => onChange(null)}
          className="absolute end-1.5 top-1/2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded border-0 bg-background p-0 text-muted opacity-0 hover:bg-fill hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default DateTimeInput;
