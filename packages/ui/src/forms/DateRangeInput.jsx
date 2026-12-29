import React from "react";
import { CalendarRange, X } from "lucide-react";
import { Button, Calendar, Checkbox, Input, Popover, PopoverContent, PopoverTrigger, cn } from "@/ui";
import { t } from "@/i18n";

import dayjs from "../helpers/dates";

// A range of dates in one field, picked in a calendar of two months: a click on the first day, a click
// on the last, and the calendar closes.
//
// value: ["2026-12-05", "2026-12-12"], two whole days (or empty). onChange receives the same shape, the
// earlier day first.
// allowTime: the calendar offers "Add a time"; the value is then two instants (ISO strings), from the
// first minute to the last one chosen, and the calendar stays open while the times are set.

const isDay = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const toDay = (date) => dayjs(date).format("YYYY-MM-DD");

// "2026-12-05" + "14:30" -> the instant, in the time of the browser. The end takes its whole minute.
const toInstant = (day, time, isEnd) => {
  const [hour, minute] = time.split(":").map(Number);
  const instant = dayjs(day).hour(hour || 0).minute(minute || 0).second(isEnd ? 59 : 0).millisecond(isEnd ? 999 : 0);
  return instant.toISOString();
};

const DateRangeInput = ({ value, onChange, allowTime = false, autoFocus, placeholder, className }) => {
  const bounds = Array.isArray(value) && value[0] && value[1] ? value : null;
  const hasTime = !!bounds && !isDay(bounds[0]);
  const [open, setOpen] = React.useState(!!autoFocus);
  // The first day clicked, while the second one is awaited
  const [start, setStart] = React.useState(null);
  // The day under the pointer (or the keyboard) while the second one is awaited: the range it would give is shown
  const [hovered, setHovered] = React.useState(null);
  const [month, setMonth] = React.useState(() => (bounds ? dayjs(bounds[0]).toDate() : new Date()));
  const [withTime, setWithTime] = React.useState(hasTime);
  const [times, setTimes] = React.useState(() => ({
    from: hasTime ? dayjs(bounds[0]).format("HH:mm") : "00:00",
    to: hasTime ? dayjs(bounds[1]).format("HH:mm") : "23:59",
  }));
  // Two months side by side, one on a narrow screen
  const months = typeof window !== "undefined" && window.innerWidth < 640 ? 1 : 2;

  const changeOpen = (next) => {
    if (next) {
      setStart(null);
      setMonth(bounds ? dayjs(bounds[0]).toDate() : new Date());
    }
    setHovered(null);
    setOpen(next);
  };

  // The value for two days: whole days, or instants when a time is set
  const emit = (fromDay, toDayValue, useTime = withTime, currentTimes = times) => {
    onChange(
      useTime
        ? [toInstant(fromDay, currentTimes.from, false), toInstant(toDayValue, currentTimes.to, true)]
        : [fromDay, toDayValue]
    );
  };

  const clickDay = (day) => {
    if (!start) {
      setStart(day);
      setHovered(null);
      return;
    }
    // Whatever the order of the two clicks
    const [from, to] = start <= day ? [start, day] : [day, start];
    emit(toDay(from), toDay(to));
    setStart(null);
    setHovered(null);
    // With a time, the calendar stays open: the times are still to set
    if (!withTime) {
      setOpen(false);
    }
  };

  const toggleTime = (checked) => {
    setWithTime(checked);
    if (bounds) {
      emit(toDay(bounds[0]), toDay(bounds[1]), checked);
    }
  };

  const changeTime = (key, time) => {
    if (!/^\d{2}:\d{2}$/.test(time)) {
      return;
    }
    const next = { ...times, [key]: time };
    setTimes(next);
    if (bounds) {
      emit(toDay(bounds[0]), toDay(bounds[1]), true, next);
    }
  };

  // What the calendar shows: from the day just clicked to the one under the pointer (the range a click
  // would give), else the range of the value
  let selected;
  if (start) {
    const end = hovered || start;
    selected = start <= end ? { from: start, to: end } : { from: end, to: start };
  } else if (bounds) {
    selected = { from: dayjs(bounds[0]).toDate(), to: dayjs(bounds[1]).toDate() };
  }

  const format = hasTime ? t("DD MMM YYYY, HH:mm") : t("DD MMM YYYY");
  const label = bounds ? `${dayjs(bounds[0]).format(format)} – ${dayjs(bounds[1]).format(format)}` : null;

  const timeInput = (key, day) => (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm tabular-nums text-secondary">{day ? dayjs(day).format(t("DD MMM YYYY")) : "—"}</span>
      <Input
        type="time"
        size="sm"
        value={times[key]}
        onChange={(e) => changeTime(key, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            setOpen(false);
          }
        }}
        className="w-[96px] tabular-nums [&::-webkit-calendar-picker-indicator]:hidden"
      />
    </label>
  );

  return (
    <div className={cn("group relative w-full min-w-0", className)}>
      <Popover open={open} onOpenChange={changeOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            autoFocus={autoFocus}
            className={cn(
              "flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded border border-solid border-border-strong bg-background px-2.5 text-start font-sans text-sm text-foreground outline-none transition-shadow focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-primary/15",
              bounds && "pe-7"
            )}
          >
            <CalendarRange className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
            <span className={cn("min-w-0 flex-1 truncate tabular-nums", !label && "text-muted")}>
              {label || placeholder || t("Pick a date")}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-2"
          // The calendar focuses the chosen day itself
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Calendar
            mode="range"
            numberOfMonths={months}
            // Side by side, a day shown in both months would be highlighted twice
            showOutsideDays={months === 1}
            selected={selected}
            // The clicks are counted here: the first one starts the range, the second one ends it
            onSelect={() => {}}
            onDayClick={clickDay}
            onDayMouseEnter={(day) => start && setHovered(day)}
            onDayFocus={(day) => start && setHovered(day)}
            month={month}
            onMonthChange={setMonth}
            autoFocus
            classNames={{
              // The months side by side; the arrows stay at the end of the row
              months: "relative flex gap-4",
              // The days between the two ends: a light band instead of the full color
              range_middle:
                "[&>button]:!rounded-none [&>button]:!bg-primary/15 [&>button]:!font-normal [&>button]:!text-foreground",
            }}
          />
          {allowTime && (
            <div className="mt-2 flex flex-col gap-2 border-0 border-t border-solid border-border px-1 pt-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-secondary">
                <Checkbox checked={withTime} onCheckedChange={(checked) => toggleTime(!!checked)} />
                {t("Add a time")}
              </label>
              {withTime && (
                <div className="flex flex-col gap-1.5">
                  {timeInput("from", bounds && bounds[0])}
                  {timeInput("to", bounds && bounds[1])}
                </div>
              )}
            </div>
          )}
        </PopoverContent>
      </Popover>
      {bounds && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("Clear the date")}
          onClick={() => onChange(["", ""])}
          className="absolute end-1 top-1 opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <X />
        </Button>
      )}
    </div>
  );
};

export default DateRangeInput;
