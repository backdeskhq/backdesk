import { CloudOff, RotateCw } from "lucide-react";
import { Button } from "@/ui";

import { StatusScreen } from "./StatusScreen";

// Displayed when the API cannot be reached (network error, deploy in progress, 5xx)
// so that we do not log the user out for a temporary issue
const ApiUnreachable = ({ title, message, onRetry }) => (
  <StatusScreen
    fullScreen
    icon={CloudOff}
    tone="warning"
    title={title || "Unable to reach the server"}
    actions={
      <Button variant="primary" onClick={() => (onRetry ? onRetry() : window.location.reload())}>
        <RotateCw aria-hidden="true" />
        Retry
      </Button>
    }
  >
    <p>{message || "Check your connection and that the application is running, then try again."}</p>
  </StatusScreen>
);

export default ApiUnreachable;
