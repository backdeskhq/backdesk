import { openConfirmDialog } from "../feedback/ConfirmDialog";
import { t } from "@/i18n";

// Promise based replacement of the native window.confirm(), using the app dialog style
// Resolves true when confirmed, false when cancelled (Cancel button, Escape key, click outside)
// Usage: confirmDialog({ message: 'Are you sure?' }).then(ok => { if (!ok) return; ... })
// The default texts are read when the dialog opens: the language is not known when this module loads
const confirmDialog = ({ title, message, confirmLabel, cancelLabel, isDanger = false } = {}) =>
  openConfirmDialog({
    title: title === undefined ? t("Please confirm") : title,
    message: message === undefined ? t("Are you sure?") : message,
    confirmLabel: confirmLabel === undefined ? t("Confirm") : confirmLabel,
    cancelLabel: cancelLabel === undefined ? t("Cancel") : cancelLabel,
    isDanger,
  });

export default confirmDialog;
