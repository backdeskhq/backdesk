import React from "react";
import moment from "moment";

// Language of the interface. The English text is the key: t("Save") shows "Save" in English and its
// entry of the dictionary of the language (src/i18n/<code>/) in the others. A text without
// translation stays in English.
// Only the interface is translated: the names of the models, of the fields and of the actions come
// from the host application, as they are written in its code.
//
// The language is the one the user chose in their account, else the `locale` option of the server,
// else the language of the browser, else English.
//
// Rules, checked by scripts/check-i18n.cjs (npm run i18n, and the tests of the package):
//   - the first argument of t, tn, tx and msg is always a plain string literal, in double quotes
//   - never call t at the top level of a module (the language is not known yet): call it when
//     rendering, or mark the text with msg("…") and translate it later with t(value)
//   - values go in {placeholders}, never in a concatenation: t("Delete {name}", { name })

// The ten most spoken languages. `locale` formats the numbers (always with Latin digits: ids and
// amounts read the same for everyone); `rtl` languages are written from right to left.
// A dictionary, the dates of moment and the calendar are only loaded for the language in use.
export const LANGUAGES = [
  { code: "en", name: "English", locale: "en-US" },
  {
    code: "zh",
    name: "中文",
    locale: "zh-CN",
    load: () => Promise.all([import("./zh"), import("moment/locale/zh-cn"), import("react-day-picker/locale/zh-CN")]),
    moment: "zh-cn",
    calendar: "zhCN",
  },
  {
    code: "hi",
    name: "हिन्दी",
    locale: "hi-IN-u-nu-latn",
    load: () => Promise.all([import("./hi"), import("moment/locale/hi"), import("react-day-picker/locale/hi")]),
    calendar: "hi",
  },
  {
    code: "es",
    name: "Español",
    locale: "es-ES",
    load: () => Promise.all([import("./es"), import("moment/locale/es"), import("react-day-picker/locale/es")]),
    calendar: "es",
  },
  {
    code: "fr",
    name: "Français",
    locale: "fr-FR",
    load: () => Promise.all([import("./fr"), import("moment/locale/fr"), import("react-day-picker/locale/fr")]),
    calendar: "fr",
  },
  {
    code: "ar",
    name: "العربية",
    locale: "ar-u-nu-latn",
    rtl: true,
    load: () => Promise.all([import("./ar"), import("moment/locale/ar"), import("react-day-picker/locale/ar")]),
    calendar: "ar",
  },
  {
    code: "bn",
    name: "বাংলা",
    locale: "bn-BD-u-nu-latn",
    load: () => Promise.all([import("./bn"), import("moment/locale/bn"), import("react-day-picker/locale/bn")]),
    calendar: "bn",
  },
  {
    code: "pt",
    name: "Português",
    locale: "pt-BR",
    load: () => Promise.all([import("./pt"), import("moment/locale/pt-br"), import("react-day-picker/locale/pt-BR")]),
    moment: "pt-br",
    calendar: "ptBR",
  },
  {
    code: "ru",
    name: "Русский",
    locale: "ru-RU",
    load: () => Promise.all([import("./ru"), import("moment/locale/ru"), import("react-day-picker/locale/ru")]),
    calendar: "ru",
  },
  {
    code: "ur",
    name: "اردو",
    locale: "ur-PK-u-nu-latn",
    rtl: true,
    // The calendar has no Urdu: its months and days stay in English
    load: () => Promise.all([import("./ur"), import("moment/locale/ur")]),
  },
];

const ENGLISH = LANGUAGES[0];

// What is loaded for the language in use
let current = ENGLISH;
let dictionary = null;
let calendarLocale;

const find = (code) => LANGUAGES.find((language) => language.code === code);

// "fr-CA" -> "fr"
const baseOf = (code) => (typeof code === "string" ? code.toLowerCase().split(/[-_]/)[0] : "");

// The first supported language of the candidates (language tags, or null), else English
export const pickLanguage = (...candidates) => {
  const match = candidates.map(baseOf).find((code) => !!find(code));
  return match || "en";
};

export const browserLanguages = () => {
  if (typeof navigator === "undefined") {
    return [];
  }
  return navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
};

export const getLanguage = () => current.code;

// Label of a language in a selector: its own name, then its name in the language of the interface
// so that anyone can read the list ("中文 · Chinois"). The second name comes from the browser.
export const languageLabel = (language) => {
  let translated = "";
  try {
    translated = new Intl.DisplayNames([getLocale()], { type: "language" }).of(language.code) || "";
  } catch {
    translated = "";
  }
  if (!translated || translated.toLowerCase() === language.name.toLowerCase()) {
    return language.name;
  }
  return `${language.name} · ${translated.charAt(0).toUpperCase()}${translated.slice(1)}`;
};

// "rtl" for the languages written from right to left (Arabic, Urdu). The page has it on <html>;
// the components that set their own direction (tabs, menus) are given it
export const getDirection = () => (current.rtl ? "rtl" : "ltr");

// Locale of the numbers
export const getLocale = () => current.locale;

// Locale of the calendar (react-day-picker): undefined in English
export const getCalendarLocale = () => calendarLocale;

// A number in the language of the interface. Thousands are always split by a thin space in English
// ("12 480.5"): a comma would read as a decimal for half of the users.
export const formatNumber = (value, options) => {
  const text = new Intl.NumberFormat(getLocale(), options).format(value);
  return current.code === "en" ? text.replace(/,/g, "\u202F") : text;
};

// Loads the language and makes it the one of the interface. Resolves once t() answers in it: call
// it before rendering a screen. A language that cannot be loaded leaves the interface in English.
export const setLanguage = async (code) => {
  const language = find(code) || ENGLISH;
  let loaded = [];
  if (language.load) {
    try {
      loaded = await language.load();
    } catch {
      return setLanguage("en");
    }
  }
  current = language;
  dictionary = loaded[0] ? loaded[0].default : null;
  calendarLocale = loaded[2] && language.calendar ? loaded[2][language.calendar] : undefined;
  moment.locale(language.moment || language.code);
  // Dates always show Latin digits, like the numbers (moment writes Arabic, Hindi and Bengali digits by default)
  if (moment.locale() !== "en") {
    moment.updateLocale(moment.locale(), { postformat: (text) => text });
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = language.code;
    document.documentElement.dir = language.rtl ? "rtl" : "ltr";
  }
  return language.code;
};

const lookup = (text) => {
  return dictionary && Object.prototype.hasOwnProperty.call(dictionary, text) ? dictionary[text] : null;
};

const fill = (text, values) => {
  if (!values) {
    return text;
  }
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match
  );
};

// t("Save") / t("Delete {name}", { name: "Ada" })
export const t = (text, values) => {
  const translated = lookup(text);
  return fill(typeof translated === "string" ? translated : text, values);
};

// Plural: tn("{count} item", "{count} items", count). The dictionary entry sits under the singular text:
// [one, other] for a language with two forms, or the forms by plural category for the others
// ({ one, few, many, other } in Russian, { zero, one, two, few, many, other } in Arabic, { other } in Chinese).
export const tn = (one, other, count, values) => {
  const translated = lookup(one);
  const rule = new Intl.PluralRules(getLocale()).select(count);
  let form;
  if (Array.isArray(translated)) {
    form = rule === "one" ? translated[0] : translated[1];
  } else if (translated && typeof translated === "object") {
    form = Object.prototype.hasOwnProperty.call(translated, rule) ? translated[rule] : translated.other;
  } else {
    form = count === 1 ? one : other;
  }
  return fill(form, { count, ...values });
};

// With React elements as values: tx("Signed in as {email}", { email: <b>{user.email}</b> }) -> nodes
export const tx = (text, values = {}) => {
  const translated = lookup(text);
  const parts = (typeof translated === "string" ? translated : text).split(/\{(\w+)\}/g);
  return parts.map((part, index) => {
    // Odd parts are the names of the placeholders
    if (index % 2 === 1 && Object.prototype.hasOwnProperty.call(values, part)) {
      return React.createElement(React.Fragment, { key: index }, values[part]);
    }
    return index % 2 === 1 ? `{${part}}` : part;
  });
};

// Marks a text written outside of a render (a constant of a module), translated later with t(value)
export const msg = (text) => text;
