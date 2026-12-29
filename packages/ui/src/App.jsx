import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { KeyRound, LogIn, UserPlus } from "lucide-react";
import { Toaster, buttonVariants } from "@/ui";

import LoginPage from "./auth/LoginPage";
import AppShell from "./shell/AppShell";
import PageLoader from "./feedback/PageLoader";
import ApiUnreachable from "./feedback/ApiUnreachable";
import { StatusScreen } from "./feedback/StatusScreen";
import NotAuthorizedIPModal from "./modals/NotAuthorizedIPModal";
import api from "./helpers/api";
import { browserLanguages, pickLanguage, setLanguage, t, tx } from "./i18n";
import { basePath, externalUrl } from "./helpers/runtime";
import { LICENSE_ENV } from "./brand";

// Living reference of the design system, in dev only (not in the build)
const Styleguide = import.meta.env.DEV ? React.lazy(() => import("./ui/Styleguide")) : null;

// Redirects to the login page, which comes back to the requested page once logged in
const RedirectToLogin = () => {
  const location = useLocation();
  const requestedPath = `${location.pathname}${location.search}`;
  const search = requestedPath !== "/" ? `?next=${encodeURIComponent(requestedPath)}` : "";
  return <Navigate to={{ pathname: "/login", search }} replace />;
};

// Neither the `users` nor the `auth` option is set: nobody can sign in. Shows what to add to the server
const NotConfigured = ({ status }) => (
  <StatusScreen fullScreen icon={UserPlus} tone="primary" title={t("Add your first user")}>
    <p>
      {t(
        "{name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart your server:",
        { name: status.app.name }
      )}
    </p>
    <pre className="mt-3 overflow-x-auto rounded-md border border-solid border-border bg-sidebar p-3 text-xs leading-5 text-foreground">
      {`users: [
  {
    email: 'you@company.com',
    role: 'admin',
    password: process.env.ADMIN_PASSWORD
  }
]`}
    </pre>
    <p>{tx("You can also plug your own login with the {auth} option.", { auth: <b>auth</b> })}</p>
  </StatusScreen>
);

// Authentication delegated to the host application (`auth` option): there is no login form here
const ExternalAuthRequired = ({ status }) => (
  <StatusScreen
    fullScreen
    icon={LogIn}
    tone="primary"
    title={t("Sign in to your application first")}
    actions={
      // The sign-in page of the application (`loginUrl` option), which can send the visitor back here
      status.login_url && (
        <a href={externalUrl(status.login_url)} className={buttonVariants({ variant: "primary", className: "no-underline" })}>
          {t("Sign in")}
        </a>
      )
    }
  >
    <p>
      {status.login_url
        ? t(
            "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel.",
            { name: status.app.name }
          )
        : t(
            "{name} uses the session of your application. Sign in there with an account allowed to open this admin panel, then reload this page.",
            { name: status.app.name }
          )}
    </p>
  </StatusScreen>
);

// The host application knows the visitor, but the license does not let them in
const LicenseRequired = ({ status }) => (
  <StatusScreen fullScreen icon={KeyRound} tone="warning" title={t("A Pro license is needed")}>
    <p>
      {t(
        "Your account has a custom role, and custom roles need a Pro license. Ask an admin of {name} to add a license key.",
        { name: status.app.name }
      )}
    </p>
  </StatusScreen>
);

const routesOf = (status) => {
  if (!status.configured) {
    return <Route path="*" element={<NotConfigured status={status} />} />;
  }
  if (status.external_auth) {
    if (status.authenticated) {
      return <Route path="*" element={<AppShell status={status} />} />;
    }
    const Screen = status.license_required ? LicenseRequired : ExternalAuthRequired;
    return <Route path="*" element={<Screen status={status} />} />;
  }
  if (!status.authenticated) {
    return (
      <>
        <Route path="/login" element={<LoginPage status={status} />} />
        <Route path="*" element={<RedirectToLogin />} />
      </>
    );
  }
  return (
    <>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<AppShell status={status} />} />
    </>
  );
};

const App = () => {
  // status: answer of GET /auth/status; error: "unreachable" or "ip"
  const [state, setState] = React.useState({ loading: true, status: null, error: null });

  const loadStatus = () => {
    setState({ loading: true, status: null, error: null });
    api
      .get("/auth/status")
      .then(async (status) => {
        // Before anyone is signed in: the `locale` option of the server, else the browser.
        // Loaded before anything is rendered: the screens read the language synchronously
        await setLanguage(pickLanguage(status.locale, ...browserLanguages()));
        document.title = status.app.name;
        setState({ loading: false, status, error: null });
      })
      .catch((e) => {
        const code = e && e.response && e.response.data && e.response.data.code;
        let error = "unreachable";
        if (code === "not_authorized_ip") {
          error = "ip";
        } else if (code === "license_required") {
          // The `authorizedIps` option of the server without a Pro license: nobody comes in
          error = "ip-license";
        }
        setState({ loading: false, status: null, error });
      });
  };

  React.useEffect(() => {
    loadStatus();
  }, []);

  if (state.loading) {
    return <PageLoader fixed="true" />;
  }
  if (state.error === "ip") {
    return <NotAuthorizedIPModal />;
  }
  if (state.error === "ip-license") {
    return (
      <StatusScreen fullScreen icon={KeyRound} tone="warning" title={t("A Pro license is needed")}>
        <p>
          {tx(
            "This admin panel is restricted to some IP addresses ({authorizedIps} option), which needs a Pro license. Until one is set, nobody can come in.",
            { authorizedIps: <b>authorizedIps</b> }
          )}
        </p>
        <p>
          {tx(
            "Set the key with the {license} option of the server or the {variable} environment variable, or remove {authorizedIps}.",
            { license: <b>license</b>, variable: <b>{LICENSE_ENV}</b>, authorizedIps: <b>authorizedIps</b> }
          )}
        </p>
      </StatusScreen>
    );
  }
  if (state.error) {
    return <ApiUnreachable onRetry={loadStatus} />;
  }

  return (
    <>
      <Toaster />
      <BrowserRouter basename={basePath}>
        <Routes>
          {Styleguide && (
            <Route
              path="/_ui"
              element={
                <React.Suspense fallback={<PageLoader fixed="true" />}>
                  <Styleguide />
                </React.Suspense>
              }
            />
          )}
          {routesOf(state.status)}
        </Routes>
      </BrowserRouter>
    </>
  );
};

export default App;
