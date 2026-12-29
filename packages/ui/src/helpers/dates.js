import dayjs from "dayjs";
import advancedFormat from "dayjs/plugin/advancedFormat";
import relativeTime from "dayjs/plugin/relativeTime";

// Dates of the interface: dayjs with what the screens use on top of its core.
//   relativeTime     .fromNow() ("3 days ago")
//   advancedFormat   the "Do" token ("4th")
// The language is set by src/i18n (setLanguage), which loads the locale of dayjs it needs.
// A dayjs date never changes: .hour(9) gives a new date, the result has to be kept.
dayjs.extend(relativeTime);
dayjs.extend(advancedFormat);

export default dayjs;
