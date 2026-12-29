// Dates of the server: dayjs with its UTC mode (dayjs.utc) and ISO weeks, plus what the date filters
// of both connectors share.
//
// Time zone: "today", "this week" or "the 5th of December" are days of the server (its local time).
// No locale is ever set here: a week runs from Monday to Sunday (ISO 8601), whatever the language
// of the interface.
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const isoWeek = require('dayjs/plugin/isoWeek');

dayjs.extend(utc);
dayjs.extend(isoWeek);

// The filters about a period, without a value: operator -> () => [start, end]
const PERIODS = {
  is_today: now => [now.startOf('day'), now.endOf('day')],
  was_yesterday: now => [now.subtract(1, 'day').startOf('day'), now.subtract(1, 'day').endOf('day')],
  // The last 7 days are today and the 6 days before
  is_in_last_7_days: now => [now.subtract(6, 'day').startOf('day'), now.endOf('day')],
  is_in_last_30_days: now => [now.subtract(29, 'day').startOf('day'), now.endOf('day')],
  is_in_current_week: now => [now.startOf('isoWeek'), now.endOf('isoWeek')],
  is_in_current_month: now => [now.startOf('month'), now.endOf('month')],
  is_in_current_year: now => [now.startOf('year'), now.endOf('year')],
  was_in_previous_week: now => [now.subtract(1, 'week').startOf('isoWeek'), now.subtract(1, 'week').endOf('isoWeek')],
  was_in_previous_month: now => [now.subtract(1, 'month').startOf('month'), now.subtract(1, 'month').endOf('month')],
  was_in_previous_year: now => [now.subtract(1, 'year').startOf('year'), now.subtract(1, 'year').endOf('year')]
};

const isPeriod = operator => Object.prototype.hasOwnProperty.call(PERIODS, operator);

// -> [start, end] as dayjs dates
const period = operator => PERIODS[operator](dayjs());

// A day written without a time ("2026-12-05"): on a date and time field it stands for the whole day
const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());

// -> [start, end] of that day, as dayjs dates
const dayBounds = value => {
  const day = dayjs(value.trim());
  return [day.startOf('day'), day.endOf('day')];
};

module.exports = dayjs;
module.exports.PERIOD_OPERATORS = Object.keys(PERIODS);
module.exports.isPeriod = isPeriod;
module.exports.period = period;
module.exports.isDay = isDay;
module.exports.dayBounds = dayBounds;
