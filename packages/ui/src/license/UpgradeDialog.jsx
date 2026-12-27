import { Sparkles } from "lucide-react";
import { Button } from "@/ui";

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
      title={details ? `${details.title} is a Pro feature` : "This is a Pro feature"}
      onClose={closeUpgradeDialog}
      footer={
        <>
          <Spacer />
          <Button onClick={closeUpgradeDialog}>Close</Button>
        </>
      }
    >
      <div className="flex gap-3 pb-4 text-sm text-subtle">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          {details ? details.description : "This needs a Pro license."} The license is a one-time purchase, verified
          offline.
        </div>
      </div>
      {canActivate ? (
        <div className="pb-2">
          <div className="mb-1.5 text-xs font-medium text-secondary">Already have a key? Paste it here</div>
          <LicenseKeyForm onActivated={closeUpgradeDialog} />
        </div>
      ) : (
        <div className="pb-2 text-sm text-subtle">Ask an admin to activate a license in Settings › License.</div>
      )}
    </Modal>
  );
};

export default UpgradeDialog;
