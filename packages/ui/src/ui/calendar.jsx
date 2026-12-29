import { DayPicker } from "react-day-picker";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "./lib/cn";
import { getCalendarLocale, getLocale } from "../i18n";

// Calendar of the design system (react-day-picker, styled with the design tokens)
// <Calendar mode="single" selected={date} onSelect={(date) => …} />

// First day of the week in the language of the interface (Monday in French, Sunday in English)
const getWeekStartsOn = () => {
  try {
    const locale = new Intl.Locale(getLocale());
    const weekInfo = locale.getWeekInfo ? locale.getWeekInfo() : locale.weekInfo;
    return weekInfo ? weekInfo.firstDay % 7 : 1;
  } catch {
    return 1;
  }
};

// Years offered in the dropdown: from 1900 (birth dates) to 20 years from now (deadlines, renewals)
const startMonth = new Date(1900, 0);
const endMonth = new Date(new Date().getFullYear() + 20, 11);

const Chevron = ({ orientation, className }) => {
  const Icon = { left: ChevronLeft, right: ChevronRight }[orientation] || ChevronDown;
  return <Icon className={cn("size-4", className)} aria-hidden="true" />;
};

const navButton =
  "inline-flex size-7 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-secondary hover:bg-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-40";

export const Calendar = ({ className, classNames, ...props }) => (
  <DayPicker
    // Names of the months and of the days, labels of the buttons
    locale={getCalendarLocale()}
    weekStartsOn={getWeekStartsOn()}
    captionLayout="dropdown"
    startMonth={startMonth}
    endMonth={endMonth}
    showOutsideDays
    fixedWeeks
    className={cn("p-1 font-sans text-sm text-foreground", className)}
    classNames={{
      months: "relative",
      month: "flex flex-col gap-2",
      // Month and year dropdowns on the left, previous / next on the right
      nav: "absolute end-0 top-0 z-10 flex items-center gap-0.5",
      button_previous: navButton,
      button_next: navButton,
      month_caption: "flex h-7 items-center pe-16",
      dropdowns: "flex items-center gap-0.5",
      dropdown_root:
        "relative inline-flex h-7 items-center rounded hover:bg-fill has-[select:focus-visible]:ring-2 has-[select:focus-visible]:ring-primary/40",
      dropdown: "absolute inset-0 z-10 m-0 w-full cursor-pointer appearance-none border-0 p-0 opacity-0",
      caption_label: "flex items-center gap-1 px-1.5 text-sm font-medium [&_svg]:size-3.5 [&_svg]:text-muted",
      month_grid: "border-collapse",
      weekdays: "",
      weekday: "h-7 w-8 p-0 text-center text-2xs font-normal text-muted",
      week: "",
      day: "p-0 text-center",
      day_button:
        "inline-flex size-8 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 font-sans text-sm text-foreground tabular-nums hover:bg-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
      today: "[&>button]:font-semibold [&>button]:text-primary",
      selected:
        "[&>button]:bg-primary [&>button]:font-medium [&>button]:text-primary-foreground [&>button:hover]:bg-primary-hover",
      outside: "[&>button]:text-muted/60",
      disabled: "[&>button]:pointer-events-none [&>button]:opacity-40",
      hidden: "invisible",
      ...classNames,
    }}
    components={{ Chevron }}
    {...props}
  />
);
