import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import moment from "moment";
import { KeyRound, LogIn, UserPlus } from "lucide-react";
import { Toaster, buttonVariants } from "@/ui";

import LoginPage from "./auth/LoginPage";
import AppShell from "./shell/AppShell";
import PageLoader from "./feedback/PageLoader";
import ApiUnreachable from "./feedback/ApiUnreachable";
import { StatusScreen } from "./feedback/StatusScreen";
import NotAuthorizedIPModal from "./modals/NotAuthorizedIPModal";
import api from "./helpers/api";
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
  <StatusScreen fullScreen icon={UserPlus} tone="primary" title="Add your first user">
    <p>
      {status.app.name} is mounted, but nobody can sign in yet. Declare who has access in the options, then restart
      your server:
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
    <p>
      You can also plug your own login with the <b>auth</b> option.
    </p>
  </StatusScreen>
);

// Authentication delegated to the host application (`auth` option): there is no login form here
const ExternalAuthRequired = ({ status }) => (
  <StatusScreen
    fullScreen
    icon={LogIn}
    tone="primary"
    title="Sign in to your application first"
    actions={
      // The sign-in page of the application (`loginUrl` option), which can send the visitor back here
      status.login_url && (
        <a href={externalUrl(status.login_url)} className={buttonVariants({ variant: "primary", className: "no-underline" })}>
          Sign in
        </a>
      )
    }
  >
    <p>
      {status.app.name} uses the session of your application. Sign in there with an account allowed to open this
      admin panel{status.login_url ? "." : ", then reload this page."}
    </p>
  </StatusScreen>
);

// The host application knows the visitor, but the license does not let them in
const LicenseRequired = ({ status }) => (
  <StatusScreen fullScreen icon={KeyRound} tone="warning" title="A Pro license is needed">
    <p>
      Your account has a custom role, and custom roles need a Pro license. Ask an admin of {status.app.name} to add a license key.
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
      .then((status) => {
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
    moment.locale("en");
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
      <StatusScreen fullScreen icon={KeyRound} tone="warning" title="A Pro license is needed">
        <p>
          This admin panel is restricted to some IP addresses (<b>authorizedIps</b> option), which needs a Pro license.
          Until one is set, nobody can come in.
        </p>
        <p>
          Set the key with the <b>license</b> option of the server or the <b>{LICENSE_ENV}</b> environment variable,
          or remove <b>authorizedIps</b>.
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
