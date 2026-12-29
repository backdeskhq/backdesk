import React from "react";
import { useLocation } from "react-router";
import { Loader2 } from "lucide-react";
import { Button, Input, buttonVariants } from "@/ui";

import api from "../helpers/api";
import utils from "../helpers/utils";
import { FormRow, ModalError } from "../modals/Modal";
import { AuthLayout, useAuthTitle } from "./AuthLayout";
import { reloadApp } from "./session";
import { apiBase } from "../helpers/runtime";
import { msg, t } from "@/i18n";

// Page requested before being redirected to the login: a path of the app, relative to its mount path.
// Resolved like the browser does, to also reject "/\evil.com" or "/<tab>/evil.com" which lead to another site
const nextPath = (location) => {
  const next = new URLSearchParams(location.search).get("next");
  if (!next || !next.startsWith("/")) {
    return "/";
  }
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch (e) {
    return "/";
  }
};

// Link-looking button of the login card
const TextButton = ({ onClick, children, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="cursor-pointer border-0 bg-transparent p-0 text-xs font-medium text-primary-hover hover:underline disabled:cursor-default disabled:opacity-60"
  >
    {children}
  </button>
);

// Why a single sign-on did not open a session (`?sso_error=` set by the server), translated when it is shown
const SSO_ERRORS = {
  unknown_user: msg("This account is not allowed to open this admin panel. Ask an admin to add your email address."),
  email_not_verified: msg("Your identity provider has not verified your email address."),
  no_email: msg("Your identity provider did not share an email address."),
  wrong_domain: msg("Sign in with an account of your organization."),
  invalid_state: msg("This sign-in has expired. Try again."),
  invalid_token: msg("The answer of your identity provider could not be verified. Try again."),
  access_denied: msg("The sign-in was cancelled."),
  provider_error: msg("Your identity provider could not be reached. Try again in a moment."),
  license_required: msg("This account needs a Pro license on this admin panel. Ask an admin."),
  not_configured: msg("This way of signing in is not available."),
  configuration: msg("Single sign-on is not set up correctly on the server."),
};

// "Continue with Google": a full page load to the server, which sends the browser to the provider
const SsoButtons = ({ providers, next, withDivider }) => {
  if (!providers || providers.length === 0) {
    return null;
  }
  const query = next && next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="flex flex-col gap-2">
      {withDivider && (
        <div className="flex items-center gap-3 text-xs text-muted" role="separator">
          <span className="h-px flex-1 bg-border" />
          {t("or")}
          <span className="h-px flex-1 bg-border" />
        </div>
      )}
      {providers.map((provider) => (
        <a
          key={provider.id}
          href={`${apiBase}/auth/sso/${encodeURIComponent(provider.id)}/start${query}`}
          className={buttonVariants({ variant: withDivider ? "secondary" : "primary", size: "lg", className: "w-full no-underline" })}
        >
          {t("Continue with {name}", { name: provider.name })}
        </a>
      ))}
    </div>
  );
};

// Two ways to sign in, depending on what the `users` option gives to each user: a password, a code sent
// by email, or both. The server never says which ones an email has: the form offers what exists at all
// (status.methods) and a wrong choice simply fails.
const LoginPage = ({ status }) => {
  const location = useLocation();
  const methods = status.methods || { password: true, email_code: false };
  const providers = status.sso || [];
  const next = nextPath(location);
  const hasForm = methods.password || methods.email_code;
  // "password" | "code-email" (asks the email) | "code" (asks the code received)
  const [step, setStep] = React.useState(methods.password ? "password" : "code-email");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  // A single sign-on that failed comes back here with its reason
  const [error, setError] = React.useState(() => {
    const code = new URLSearchParams(location.search).get("sso_error");
    return code ? t(SSO_ERRORS[code] || SSO_ERRORS.provider_error) : "";
  });
  useAuthTitle(status.app, t("Login"));

  const goTo = (nextStep) => {
    setError("");
    setCode("");
    setStep(nextStep);
  };

  const fail = (e) => {
    setLoading(false);
    setError(utils.getErrorMessage(e));
  };

  const login = (credentials) => {
    setLoading(true);
    setError("");
    api
      .post("/auth/login", { email, ...credentials })
      .then(() => reloadApp(next))
      .catch(fail);
  };

  const sendCode = () => {
    setLoading(true);
    setError("");
    api
      .post("/auth/code", { email })
      .then(() => {
        setLoading(false);
        setCode("");
        setStep("code");
      })
      .catch(fail);
  };

  const submit = (event) => {
    event.preventDefault();
    if (step === "password") {
      login({ password });
    } else if (step === "code-email") {
      sendCode();
    } else {
      login({ code });
    }
  };

  const emailField = (
    <FormRow label={t("Email address")} htmlFor="login-email">
      <Input
        id="login-email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t("you@company.com")}
        autoComplete="email"
        autoFocus
        required
      />
    </FormRow>
  );

  // Nobody has a password nor an email code: single sign-on is the only way in
  if (!hasForm && providers.length > 0) {
    return (
      <AuthLayout app={status.app} title={t("Log in to {name}", { name: status.app.name })}>
        <div className="flex flex-col gap-4">
          {error && <ModalError>{error}</ModalError>}
          <SsoButtons providers={providers} next={next} />
        </div>
      </AuthLayout>
    );
  }

  if (step === "code") {
    return (
      <AuthLayout
        app={status.app}
        title={t("Enter your code")}
        description={t("If {email} can sign in with a code, we just sent it. It is valid for 10 minutes.", { email })}
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <FormRow label={t("6-digit code")} htmlFor="login-code">
            <Input
              id="login-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              className="tracking-[0.3em]"
              autoFocus
              required
            />
          </FormRow>
          {error && <ModalError>{error}</ModalError>}
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading || code.length !== 6}>
            {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t("Log in")}
          </Button>
          <div className="flex items-center justify-between">
            <TextButton onClick={() => goTo("code-email")}>{t("Use another email")}</TextButton>
            <TextButton onClick={sendCode} disabled={loading}>
              {t("Send a new code")}
            </TextButton>
          </div>
        </form>
      </AuthLayout>
    );
  }

  if (step === "code-email") {
    return (
      <AuthLayout
        app={status.app}
        title={t("Log in to {name}", { name: status.app.name })}
        description={t("We send you a code by email, no password needed.")}
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          {emailField}
          {error && <ModalError>{error}</ModalError>}
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading || !email}>
            {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t("Email me a code")}
          </Button>
          {methods.password && (
            <div className="text-center">
              <TextButton onClick={() => goTo("password")}>{t("Use a password instead")}</TextButton>
            </div>
          )}
          <SsoButtons providers={providers} next={next} withDivider />
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout app={status.app} title={t("Log in to {name}", { name: status.app.name })}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {emailField}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-medium text-secondary">
              {t("Password")}
            </label>
            {methods.email_code && <TextButton onClick={() => goTo("code-email")}>{t("Email me a code instead")}</TextButton>}
          </div>
          <Input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        {error && <ModalError>{error}</ModalError>}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading || !email || !password}>
          {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t("Log in")}
        </Button>
        <SsoButtons providers={providers} next={next} withDivider />
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
