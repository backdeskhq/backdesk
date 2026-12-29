import React from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { Button, Textarea, toast } from "@/ui";
import { t } from "@/i18n";

import api from "../helpers/api";
import utils from "../helpers/utils";
import { ModalError } from "../modals/Modal";
import { useShell } from "../shell/useShell";
import { BRAND_URLS } from "../brand";
import { licenseReasonMessage } from "./upgrade";

// Link to the pricing page of the product
export const BuyLicenseLink = ({ children }) => (
  <a
    href={BRAND_URLS.pricing}
    target="_blank"
    rel="noreferrer"
    className="inline-flex items-center gap-1 text-sm font-medium text-primary-hover no-underline hover:underline"
  >
    {children || t("Buy a license")}
    <ExternalLink className="size-3.5" aria-hidden="true" />
  </a>
);

// Field to paste a license key. The key is verified offline by the server; onActivated(license) once accepted
const LicenseKeyForm = ({ onActivated, autoFocus = false }) => {
  const shell = useShell();
  const [key, setKey] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  const activate = () => {
    setSaving(true);
    setError("");
    api
      .put("/app/license", { key: key.trim() })
      .then((license) => {
        setSaving(false);
        setKey("");
        shell.setLicense(license);
        toast.success(t("The license has been activated"));
        if (onActivated) {
          onActivated(license);
        }
      })
      .catch((e) => {
        setSaving(false);
        const data = e && e.response && e.response.data;
        setError(
          data && data.code === "invalid_license"
            ? licenseReasonMessage(data.reason, data.message)
            : utils.getErrorMessage(e)
        );
      });
  };

  return (
    <div>
      <ModalError>{error}</ModalError>
      <Textarea
        aria-label={t("License key")}
        rows={3}
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="BD1.…"
        spellCheck={false}
        autoFocus={autoFocus}
        className="font-mono text-xs [overflow-wrap:anywhere]"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={saving || !key.trim()} onClick={activate}>
          {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t("Activate")}
        </Button>
        <BuyLicenseLink />
      </div>
    </div>
  );
};

export default LicenseKeyForm;
