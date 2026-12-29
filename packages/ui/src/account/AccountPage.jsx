import React from "react";
import { Loader2 } from "lucide-react";
import { Button, Input, Select, toast } from "@/ui";

import api from "../helpers/api";
import cacheHelper from "../helpers/cache";
import utils from "../helpers/utils";
import { LANGUAGES, languageLabel, t } from "../i18n";
import ImageUpload from "../forms/ImageUpload";
import { FormRow, ModalError } from "../modals/Modal";
import { SettingsPage, SettingsSection } from "../settings/SettingsLayout";
import { useShell } from "../shell/useShell";

// Account of the user (/account): the profile and the language of the interface. The email address and
// the way to sign in come from the configuration of the server (`users` option) or from the host
// application (`auth` option).

const SaveButton = ({ saving, disabled, children }) => (
  <div className="mt-4 flex justify-end">
    <Button type="submit" variant="primary" disabled={saving || disabled}>
      {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
      {children || t("Save")}
    </Button>
  </div>
);

const AccountPage = () => {
  const shell = useShell();
  const app = cacheHelper.get("app");
  const externalAuth = cacheHelper.get("external_auth") === true;
  const [profile, setProfile] = React.useState(() => ({
    firstname: shell.user.firstname || "",
    lastname: shell.user.lastname || "",
    thumbnail: shell.user.thumbnail || "",
  }));
  // "" = automatic: the language of the server (`locale` option), else the one of the browser
  const [language, setLanguage] = React.useState(cacheHelper.get("locale") || "");
  const [saving, setSaving] = React.useState(""); // "profile" or "language"
  const [errors, setErrors] = React.useState({});

  React.useEffect(() => {
    document.title = `${app.name} › ${t("Account")}`;
  }, []);

  // The sidebar, the mentions and the comments show the new values right away
  const updateUser = (changes) => {
    const user = { ...shell.user, ...changes };
    shell.setUser(user);
    cacheHelper.set("user", user);
  };

  const submit = (key, request, success, after) => (event) => {
    event.preventDefault();
    setSaving(key);
    setErrors((prev) => ({ ...prev, [key]: "" }));
    request()
      .then(() => {
        setSaving("");
        toast.success(success);
        after();
      })
      .catch((e) => {
        setSaving("");
        setErrors((prev) => ({ ...prev, [key]: utils.getErrorMessage(e) }));
      });
  };

  const languageOptions = [
    { value: "", label: t("Automatic") },
    ...LANGUAGES.map((entry) => ({ value: entry.code, label: languageLabel(entry) })),
  ];

  return (
    <SettingsPage title={t("Account")} description={t("Your profile, as the other users see it.")}>
      <SettingsSection aside title={t("Profile")} description={t("Your name and photo, shown to the other users.")}>
        <form
          onSubmit={submit(
            "profile",
            () => api.put("/app/account", profile),
            t("Your profile has been saved"),
            () => updateUser(profile)
          )}
        >
          <ModalError>{errors.profile}</ModalError>
          <div className="mb-4">
            <ImageUpload
              image={profile.thumbnail}
              shape="circle"
              label={t("Upload a photo")}
              onChange={(thumbnail) => setProfile((prev) => ({ ...prev, thumbnail }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <FormRow label={t("First name")} htmlFor="account-firstname">
              <Input
                id="account-firstname"
                value={profile.firstname}
                onChange={(e) => setProfile({ ...profile, firstname: e.target.value })}
                required
              />
            </FormRow>
            <FormRow label={t("Last name")} htmlFor="account-lastname">
              <Input
                id="account-lastname"
                value={profile.lastname}
                onChange={(e) => setProfile({ ...profile, lastname: e.target.value })}
                required
              />
            </FormRow>
          </div>
          <SaveButton saving={saving === "profile"} />
        </form>
      </SettingsSection>

      <SettingsSection
        aside
        title={t("Language")}
        description={t("The language of the interface, for you only. Automatic follows the language of this admin panel, or of your browser. The names of your data stay as they are.")}
      >
        <form
          onSubmit={submit(
            "language",
            () => api.put("/app/account", { locale: language || null }),
            t("Your language has been saved"),
            // Every screen reads the language when it renders: start again with the new one
            () => window.location.reload()
          )}
        >
          <ModalError>{errors.language}</ModalError>
          <FormRow label={t("Language")} htmlFor="account-language">
            <Select
              inputId="account-language"
              options={languageOptions}
              value={languageOptions.find((option) => option.value === language) || languageOptions[0]}
              onChange={(option) => setLanguage(option.value)}
            />
          </FormRow>
          <SaveButton saving={saving === "language"} disabled={language === (cacheHelper.get("locale") || "")} />
        </form>
      </SettingsSection>

      <SettingsSection aside title={t("Email address and sign-in")}>
        <FormRow label={t("Email address")}>
          <div className="flex h-8 items-center rounded border border-solid border-border bg-sidebar px-2.5 text-sm text-secondary">
            {shell.user.email}
          </div>
        </FormRow>
        <p className="m-0 mt-3 text-sm text-subtle">
          {externalAuth
            ? t("You are signed in through your application: your email address and password are managed there.")
            : t(
                "Your email address and the way you sign in are set in the configuration of {app}. Ask an admin to change them.",
                { app: app.name }
              )}
        </p>
      </SettingsSection>
    </SettingsPage>
  );
};

export default AccountPage;
