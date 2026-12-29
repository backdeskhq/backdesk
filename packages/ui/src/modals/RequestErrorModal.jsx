import React from "react";
import { AlertTriangle, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/ui";

import { Modal, Spacer } from "./Modal";
import { t } from "@/i18n";

// Error returned by the server (or no answer at all) while loading a list
const RequestErrorModal = ({ isUnreachable, error, closeFn }) => {
  const [loading, setLoading] = React.useState(false);

  return (
    <Modal
      size="sm"
      title={isUnreachable ? t("The server could not be reached") : t("The server returned an error")}
      onClose={closeFn}
      onSubmit={(e) => {
        e.preventDefault();
        setLoading(true);
        window.location.reload();
      }}
      footer={
        <>
          <Spacer />
          <Button onClick={closeFn}>{t("Close")}</Button>
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
            {t("Retry")}
          </Button>
        </>
      }
    >
      <div className="flex gap-3 pb-2 text-sm text-subtle">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger-text" aria-hidden="true" />
        {isUnreachable ? (
          <div>{t("Check your connection and that the application is running, then try again.")}</div>
        ) : (
          <div className="[overflow-wrap:anywhere]">{error || t("An error occured")}</div>
        )}
      </div>
    </Modal>
  );
};

export default RequestErrorModal;
