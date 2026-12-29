import { Loader2 } from "lucide-react";
import { t } from "@/i18n";

// Loading of a whole page (fixed: the whole window, while the app starts)
const PageLoader = ({ fixed }) => (
  <div
    className={`flex items-center justify-center bg-background ${
      fixed ? "fixed inset-0 z-[11]" : "h-full w-full py-16"
    }`}
    role="status"
    aria-label={t("Loading")}
  >
    <Loader2 className="size-5 animate-spin text-muted" aria-hidden="true" />
  </div>
);

export default PageLoader;
