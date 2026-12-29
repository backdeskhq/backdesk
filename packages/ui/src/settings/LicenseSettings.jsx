import React from "react";
import { Check, Minus } from "lucide-react";
import { Badge, Button, toast } from "@/ui";
import { msg, t } from "@/i18n";

import api from "../helpers/api";
import utils from "../helpers/utils";
import confirmDialog from "../helpers/confirm";
import LicenseKeyForm, { BuyLicenseLink } from "../license/LicenseKeyForm";
import { licenseReasonMessage } from "../license/upgrade";
import { SettingsPage, SettingsSection, SettingsSkeleton } from "./SettingsLayout";
import { useShell } from "../shell/useShell";
import { BRAND_NAME } from "../brand";

// What each plan includes (same table as the pricing page)
const comparison = [
  { label: msg("Data: create, update, delete, filters, segments, actions, CSV export"), free: true },
  { label: msg("Dashboards and charts, model settings, collaboration"), free: true },
  { label: msg("Unlimited users"), free: true },
  { label: msg("Custom roles (per-model permissions)"), free: false },
  { label: msg("AI agents: MCP server, agent keys, human approvals, agent logs"), free: false },
  { label: msg("IP restriction: the admin only answers to the addresses you list"), free: false },
  { label: msg("Single sign-on: Google, Microsoft, Okta, GitHub, OpenID Connect"), free: false },
];

const Included = ({ value }) => {
  if (value === true || value === undefined) {
    return <Check className="size-4 text-success" aria-label={t("Included")} />;
  } else if (value === false) {
    return <Minus className="size-4 text-disabled" aria-label={t("Not included")} />;
  }
  return <span className="text-secondary">{value}</span>;
};

const Detail = ({ label, children }) => (
  <div className="flex items-baseline gap-3 border-0 border-b border-solid border-fill py-2 text-sm last:border-b-0">
    <span className="w-[140px] shrink-0 text-muted">{label}</span>
    <span className="min-w-0 text-foreground [overflow-wrap:anywhere]">{children}</span>
  </div>
);

// Settings › License: current plan, license key (one-time purchase, verified offline)
const LicenseSettings = () => {
  const shell = useShell();
  const [loaded, setLoaded] = React.useState(false);
  const license = shell.license;

  React.useEffect(() => {
    api
      .get("/app/license")
      .then((data) => shell.setLicense(data))
      .catch((e) => toast.error(utils.getErrorMessage(e)))
      .finally(() => setLoaded(true));
  }, []);

  const removeKey = async () => {
    const confirmed = await confirmDialog({
      title: t("Remove the license key"),
      message: t(
        "This admin panel goes back to the free plan: AI agents stop working and the users with a custom role cannot sign in anymore. If your server restricts the admin to some IP addresses, nobody can come in until a key is set in its options. Nothing is deleted, and you can paste the key again at any time."
      ),
      confirmLabel: t("Remove the key"),
      isDanger: true,
    });
    if (confirmed) {
      api
        .delete("/app/license")
        .then((data) => {
          shell.setLicense(data);
          toast.success(t("The license key has been removed"));
        })
        .catch((e) => toast.error(utils.getErrorMessage(e)));
    }
  };

  if (!loaded || !license) {
    return (
      <SettingsPage title={t("License")}>
        <SettingsSkeleton />
      </SettingsPage>
    );
  }

  const isPro = license.plan === "pro" && license.valid !== false;
  // A key is stored but it is not accepted (damaged, or signed by another key)
  const hasRejectedKey = !isPro && !!license.reason;
  const hasKey = isPro || hasRejectedKey || !!license.email;

  return (
    <SettingsPage
      title={t("License")}
      description={t(
        "{brand} is free for small teams. The Pro license is a one-time purchase, verified on your server: no account, no call to a license server.",
        { brand: BRAND_NAME }
      )}
    >
      <SettingsSection aside title={t("Current plan")}>
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          {isPro ? "Pro" : t("Free")}
          {isPro && <Badge variant="primary">{t("Active")}</Badge>}
        </div>
        {hasRejectedKey && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-solid border-danger-border bg-danger/5 px-3 py-2 text-sm text-danger-text"
          >
            {licenseReasonMessage(license.reason, t("The license key of this installation is not valid."))}
          </div>
        )}
        {hasKey && (
          <div className="mt-3 rounded-lg border border-solid border-border px-3">
            {license.email && <Detail label={t("Licensed to")}>{license.email}</Detail>}
            {license.projects !== undefined && license.projects !== null && (
              <Detail label={t("Projects")}>{license.projects === "unlimited" ? t("Unlimited") : license.projects}</Detail>
            )}
            {isPro && <Detail label={t("Validity")}>{t("Never expires, every version included")}</Detail>}
          </div>
        )}
        {hasKey && (
          <div className="mt-3">
            <Button variant="danger" onClick={removeKey}>
              {t("Remove the key")}
            </Button>
          </div>
        )}
      </SettingsSection>

      <SettingsSection
        aside
        title={hasKey ? t("Replace the key") : t("License key")}
        description={t(
          "Paste the key you received by email. It can also be set in your code or with an environment variable."
        )}
      >
        <LicenseKeyForm />
      </SettingsSection>

      <SettingsSection title={t("What Pro unlocks")}>
        <div className="overflow-x-auto rounded-lg border border-solid border-border">
          <table className="w-full min-w-[480px] border-collapse text-sm">
            <thead>
              <tr className="h-[34px] bg-sidebar text-start text-xs text-muted">
                <th scope="col" className="border-0 border-b border-solid border-border px-4 py-0 font-medium">
                  {t("Feature")}
                </th>
                <th scope="col" className="w-[150px] border-0 border-b border-solid border-border px-3 py-0 font-medium">
                  {t("Free")}
                </th>
                <th scope="col" className="w-[120px] border-0 border-b border-solid border-border px-3 py-0 font-medium">
                  Pro
                </th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr
                  key={row.label}
                  className="h-10 [&:last-child>td]:border-b-0 [&>td]:border-0 [&>td]:border-b [&>td]:border-solid [&>td]:border-fill [&>td]:py-1.5 [&>td]:align-middle"
                >
                  <td className="px-4 text-foreground">{t(row.label)}</td>
                  <td className="px-3">
                    <Included value={row.free} />
                  </td>
                  <td className="px-3">
                    <Included value={row.pro} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!isPro && (
          <div className="mt-4">
            <BuyLicenseLink />
          </div>
        )}
      </SettingsSection>
    </SettingsPage>
  );
};

export default LicenseSettings;
