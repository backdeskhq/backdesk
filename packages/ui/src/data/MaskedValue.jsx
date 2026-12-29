import React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/ui";
import { t } from "@/i18n";

import cacheHelper from "../helpers/cache";
import CopyField from "../forms/CopyField";
import RevealModal from "../modals/RevealModal";

// What the server sends instead of the value of a masked field (`access: 'masked'` or `'reveal'`)
export const isMasked = (value) =>
  !!value && typeof value === "object" && !Array.isArray(value) && value.type === "masked";

// The value never reached the browser: the dots say that there is one
export const MaskDots = () => (
  <span className="select-none tracking-widest text-muted" aria-label={t("Masked value")} title={t("Masked value")}>
    ••••••••
  </span>
);

// A masked value in the page of a record. With `access: 'reveal'`, an admin can read it after
// confirming who they are; it is forgotten when they leave the page (give the component a `key`
// per record, so that nothing of a record stays on screen for the next one).
const MaskedValue = ({ modelSlug, itemId, field, revealable }) => {
  const [revealed, setRevealed] = React.useState(null);
  const [asking, setAsking] = React.useState(false);
  // "password", "code", or null when this user cannot reveal anything
  const method = cacheHelper.get("confirm_with");

  if (revealed !== null) {
    const text = typeof revealed.value === "string" ? revealed.value : JSON.stringify(revealed.value);
    return (
      <div className="flex items-center gap-2 font-normal">
        <CopyField value={text === null || typeof text === "undefined" ? "" : text} label={field} className="min-w-0 flex-1" />
        <Button onClick={() => setRevealed(null)} aria-label={t("Hide the value")}>
          <EyeOff aria-hidden="true" />
          {t("Hide")}
        </Button>
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-3">
      <MaskDots />
      {revealable && method && itemId && (
        <Button size="sm" onClick={() => setAsking(true)}>
          <Eye aria-hidden="true" />
          {t("Reveal")}
        </Button>
      )}
      {asking && (
        <RevealModal
          modelSlug={modelSlug}
          itemId={itemId}
          field={field}
          method={method}
          onReveal={(value) => setRevealed({ value })}
          closeFn={() => setAsking(false)}
        />
      )}
    </span>
  );
};

export default MaskedValue;
