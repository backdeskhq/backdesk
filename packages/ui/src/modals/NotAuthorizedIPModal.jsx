import { ShieldAlert } from "lucide-react";

import { StatusScreen } from "../feedback/StatusScreen";
import { t } from "@/i18n";

// The server refuses the IP address of the user (authorizedIps option)
const NotAuthorizedIPModal = () => {
  return (
    <StatusScreen fullScreen icon={ShieldAlert} title={t("Access not allowed from here")}>
      <p>
        {t(
          "You are not allowed to access this admin panel from your current place. Ask the technical manager of your team."
        )}
      </p>
    </StatusScreen>
  );
};

export default NotAuthorizedIPModal;
