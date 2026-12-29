import { Sparkles } from "lucide-react";
import { Button } from "@/ui";
import { t } from "@/i18n";

import cacheHelper from "../helpers/cache";
import { Modal, Spacer } from "../modals/Modal";
import LicenseKeyForm from "./LicenseKeyForm";
import { PRO_FEATURES, closeUpgradeDialog, useUpgradeDialogFeature } from "./upgrade";

// Shown when the server refuses a request that needs the Pro license (402)
const UpgradeDialog = () => {
  const feature = useUpgradeDialogFeature();
  if (!feature) {
    return null;
  }
  const details = PRO_FEATURES[feature];
  const canActivate = cacheHelper.isAdmin();

  return (
    <Modal
      size="sm"
      title={details ? t("{feature} is a Pro feature", { feature: t(details.title) }) : t("This is a Pro feature")}
      onClose={closeUpgradeDialog}
      footer={
        <>
          <Spacer />
          <Button onClick={closeUpgradeDialog}>{t("Close")}</Button>
        </>
      }
    >
      <div className="flex gap-3 pb-4 text-sm text-subtle">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          {details ? t(details.description) : t("This needs a Pro license.")}{" "}
          {t("The license is a one-time purchase, verified offline.")}
        </div>
      </div>
      {canActivate ? (
        <div className="pb-2">
          <div className="mb-1.5 text-xs font-medium text-secondary">{t("Already have a key? Paste it here")}</div>
          <LicenseKeyForm onActivated={closeUpgradeDialog} />
        </div>
      ) : (
        <div className="pb-2 text-sm text-subtle">
          {t("Ask an admin to activate a license in Settings › License.")}
        </div>
      )}
    </Modal>
  );
};

export default UpgradeDialog;
