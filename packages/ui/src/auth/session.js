import api from "../helpers/api";
import { appHref, externalUrl } from "../helpers/runtime";

// Loads a page of the app from scratch (the session cookie changed: the status and the bootstrap are read again)
export const reloadApp = (path = "/") => {
  window.location.assign(appHref(path));
};

// Ends the session (the server clears the cookie), then goes to the login page
// With the login of the host application (`auth` option), the session is ended there: its `logoutUrl`
export const logout = (logoutUrl = null) => {
  if (logoutUrl) {
    window.location.assign(externalUrl(logoutUrl));
    return;
  }
  api
    .post("/auth/logout")
    .catch(() => {})
    .then(() => reloadApp("/login"));
};
