import { toast } from "@/ui";
import { t } from "@/i18n";

// Copies a text to the clipboard and says so
export const copyText = (text, message) => {
  const done = () => toast.success(message === undefined ? t("Copied to the clipboard") : message);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, () => toast.error(t("The text could not be copied")));
    return;
  }
  // Pages served over http (not localhost) have no clipboard API
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand("copy");
    done();
  } catch (e) {
    toast.error(t("The text could not be copied"));
  }
  document.body.removeChild(textarea);
};
