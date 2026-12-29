// Dictionary of this language: English text -> translated text, or the plural forms of a text used with tn.
// One file per area of the interface; a text used in several areas is written once, in common.js
// (scripts/check-i18n.cjs refuses a text translated twice).
import account from "./account";
import collab from "./collab";
import common from "./common";
import dashboardsForms from "./dashboards-forms";
import lists from "./lists";
import records from "./records";
import server from "./server";
import settings from "./settings";
import shell from "./shell";

export default {
  ...account,
  ...collab,
  ...common,
  ...dashboardsForms,
  ...lists,
  ...records,
  ...server,
  ...settings,
  ...shell,
};
