import cacheHelper from "./cache";
import { formatNumber, t } from "../i18n";

const utils = {
  displayNumber(figure, inCents = false) {
    const safeFigure = parseFloat(figure);
    const realFigure = inCents ? safeFigure / 100 : safeFigure;
    return utils.formatNumber(realFigure);
  },

  // Amount of a currency field: two decimals when it has cents ("428.40"), none otherwise ("48")
  displayAmount(figure, inCents = false) {
    const safeFigure = parseFloat(figure);
    const amount = inCents ? safeFigure / 100 : safeFigure;
    if (!Number.isFinite(amount)) {
      return figure;
    }
    const decimals = Math.round(amount * 100) % 100 === 0 ? 0 : 2;
    return formatNumber(amount, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  },

  // Readable field name: "createdAt" => "Created at", "user_id" => "User ID", "_id" => "ID"
  humanizeFieldName(key) {
    if (!key || typeof key !== "string") {
      return key;
    }
    const name = key
      .replace(/^_+/, "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[_\-.]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase()
      .replace(/\bid\b/g, "ID");
    return name ? name.charAt(0).toUpperCase() + name.slice(1) : key;
  },

  // Readable big numbers: 1234567.891 => "1 234 567.89" (narrow no-break space between thousands)
  formatNumber(value, maximumFractionDigits = 2) {
    const number = typeof value === "number" ? value : parseFloat(value);
    if (!Number.isFinite(number)) {
      return value;
    }
    return formatNumber(number, { maximumFractionDigits });
  },

  validateEmail(email) {
    const re =
      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return re.test(String(email).toLowerCase());
  },

  validateUrl(url) {
    return (
      typeof url === "string" &&
      (url.startsWith("http://") || url.startsWith("https://") || url.includes(".myshopify.com"))
    );
  },

  capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
  },

  getSafeLink(string) {
    return string?.includes("http") || string?.includes("https") ? string : `https://${string}`;
  },

  getModelSlug(modelName) {
    const models = cacheHelper.get("models");
    const matchingModel = models.find((model) => model.realname === modelName);
    return matchingModel ? matchingModel.slug : "";
  },

  // Readable message from an axios error, including network errors where there is no response
  // The messages of the server are in English: the ones the dictionary knows are translated (src/i18n/fr/server.js)
  getErrorMessage(e, fallback) {
    if (e && e.response && e.response.data && e.response.data.message) {
      return t(e.response.data.message);
    }
    if (e && e.config && !e.response) {
      return t("Unable to reach the server, please check your connection and try again.");
    }
    return fallback || t("An error occured, please try again.");
  },

  // The API answered but rejected the session (invalid or expired token)
  isAuthError(e) {
    return !!(e && e.response && e.response.status >= 400 && e.response.status < 500);
  },
};

export default utils;
