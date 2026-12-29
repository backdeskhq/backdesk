import { Sparkles } from "lucide-react";
import { Badge } from "@/ui";
import { t } from "@/i18n";

import LicenseKeyForm from "./LicenseKeyForm";
import { PRO_FEATURES } from "./upgrade";

// Small "Pro" tag next to the name of a gated feature
export const ProBadge = () => <Badge variant="primary">Pro</Badge>;

// Upgrade state of a settings page that needs the Pro license: what it does, paste a key or buy one.
// children: extra details on what the feature covers
const UpgradeNotice = ({ feature, children }) => {
  const details = PRO_FEATURES[feature];
  return (
    <div className="rounded-lg border border-solid border-border bg-sidebar p-6 max-sm:p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="m-0 flex items-center gap-2 text-sm font-semibold text-foreground">
            {t(details.title)} <ProBadge />
          </h2>
          <p className="m-0 mt-1 text-sm leading-5 text-subtle">{t(details.description)}</p>
          {children && <div className="mt-2 text-sm leading-5 text-subtle">{children}</div>}
        </div>
      </div>
      <div className="mt-5 border-0 border-t border-solid border-border pt-5">
        <div className="mb-1.5 text-xs font-medium text-secondary">
          {t("One-time purchase, no subscription. Paste your license key to unlock it")}
        </div>
        <LicenseKeyForm />
      </div>
    </div>
  );
};

export default UpgradeNotice;
