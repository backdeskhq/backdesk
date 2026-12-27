import { openConfirmDialog } from "../feedback/ConfirmDialog";

// Promise based replacement of the native window.confirm(), using the app dialog style
// Resolves true when confirmed, false when cancelled (Cancel button, Escape key, click outside)
// Usage: confirmDialog({ message: 'Are you sure?' }).then(ok => { if (!ok) return; ... })
const confirmDialog = ({
  title = "Please confirm",
  message = "Are you sure?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  isDanger = false,
} = {}) => openConfirmDialog({ title, message, confirmLabel, cancelLabel, isDanger });

export default confirmDialog;
