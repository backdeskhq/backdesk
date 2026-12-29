import React from "react";
import { Avatar, cn } from "@/ui";

import BrandMark from "../brand/BrandMark";
import { BRAND_NAME, BRAND_URLS } from "../brand";
import { t } from "@/i18n";

// Page of the authentication (login): centered card on a light background.
// app: { name, thumbnail } of the back-office (GET /auth/status), shown above the card

export const AuthLayout = ({ app, title, description, children, footer }) => (
  <div className="h-screen overflow-y-auto bg-sidebar">
    <div className="flex min-h-full flex-col items-center px-4 py-12 max-sm:py-8">
      {app && (
        <div className="mb-8 flex items-center gap-2.5 text-md font-semibold text-foreground">
          <Avatar name={app.name} src={app.thumbnail || undefined} shape="square" size="md" tone="primary" />
          {app.name}
        </div>
      )}
      <div className="w-full max-w-[400px] rounded-xl border border-solid border-border bg-background p-8 shadow-popover max-sm:p-6">
        {title && <h1 className="m-0 text-xl font-semibold tracking-[-0.01em] text-foreground">{title}</h1>}
        {description && <p className="m-0 mt-1.5 text-sm leading-5 text-subtle">{description}</p>}
        <div className={cn(title && "mt-6")}>{children}</div>
      </div>
      {footer && <div className="mt-6 text-center text-sm text-subtle">{footer}</div>}
      <a
        href={BRAND_URLS.site}
        target="_blank"
        rel="noreferrer"
        className="mt-8 flex items-center gap-1.5 text-xs text-muted no-underline hover:text-secondary"
      >
        <BrandMark size={14} />
        {t("Powered by {name}", { name: BRAND_NAME })}
      </a>
    </div>
  </div>
);

// Title of the browser tab of an authentication page: "Back-office › Login"
export const useAuthTitle = (app, page) => {
  React.useEffect(() => {
    document.title = `${app.name} › ${page}`;
  }, [app.name, page]);
};
