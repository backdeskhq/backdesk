import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import { ShieldX } from "lucide-react";

// Main components
import DashboardRoutes from "../dashboard/DashboardRoutes";
import CollaborationPage from "../collab/CollaborationPage";
import SettingsRoutes from "../settings/SettingsRoutes";
import DataRoutes from "../data/DataRoutes";
import AccountPage from "../account/AccountPage";

// App shell (single sidebar, command palette)
import ShellSidebar from "./Sidebar";
import CommandPalette from "./CommandPalette";
import { useShell } from "./useShell";

// General components
import PageLoader from "../feedback/PageLoader";
import ApiUnreachable from "../feedback/ApiUnreachable";
import { StatusScreen } from "../feedback/StatusScreen";
import NotAuthorizedIPModal from "../modals/NotAuthorizedIPModal";
import UpgradeDialog from "../license/UpgradeDialog";

// Helpers
import cacheHelper from "../helpers/cache";
import api from "../helpers/api";
import { browserLanguages, pickLanguage, setLanguage, t } from "../i18n";
import utils from "../helpers/utils";

// Active users, as the @mentions of the collaboration tools read them
const loadMentionableUsers = (currentUser) =>
  api
    .get("/app/users")
    .then(({ users }) => {
      const activeUsers = users
        .filter((user) => user.is_active === true)
        .map((user) => ({ id: user._id, display: `${user.firstname} ${user.lastname}` }));
      cacheHelper.set("teammates", activeUsers);
      cacheHelper.set(
        "teammates_without_current",
        activeUsers.filter((user) => user.id !== currentUser._id)
      );
    })
    .catch((err) => console.log("===err", err));

// The app once logged in: loads everything the screens need (GET /app/bootstrap), then the sidebar and the pages
// status: answer of GET /auth/status
const AppShell = ({ status }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const shell = useShell();
  // error: { type: "ip" | "unreachable", message }
  const [state, setState] = useState({ loading: true, error: null, uiConfig: null });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const init = () => {
    setState({ loading: true, error: null, uiConfig: null });
    cacheHelper.reset();

    api
      .get("/app/bootstrap")
      .then(async (data) => {
        // Models list - only the ones the role can see
        const visibleModels = data.perm_ui.visible_models;
        const availableModels = data.models.filter(
          (model) => visibleModels.includes("*") || visibleModels.includes(model.slug)
        );

        // The language the user chose in their account, else the one of the server, else the browser.
        // Loaded before anything is rendered: the screens read it synchronously
        const locale = data.locale || {};
        await setLanguage(pickLanguage(locale.user, locale.default, ...browserLanguages()));
        cacheHelper.set("locale", locale.user || null);

        // Read synchronously by the screens and the helpers
        cacheHelper.set("user", data.user);
        cacheHelper.set("app", data.app);
        cacheHelper.set("role", data.role);
        cacheHelper.set("role_name", data.role_name);
        cacheHelper.set("perm_ui", data.perm_ui);
        cacheHelper.set("models", availableModels);
        cacheHelper.set("features", data.features || {});
        // How this user confirms who they are before a masked value is revealed (null: they cannot)
        cacheHelper.set("confirm_with", data.confirm_with || null);
        cacheHelper.set("external_auth", status.external_auth === true);
        cacheHelper.set("logout_url", status.logout_url || null);

        // Updated by the settings pages without a reload
        shell.setApp(data.app);
        shell.setUser(data.user);
        shell.setLicense(data.license);

        // Active users for the collaboration tools (@mentions)
        loadMentionableUsers(data.user);

        setState({ loading: false, error: null, uiConfig: data.perm_ui });
      })
      .catch((e) => {
        const response = e && e.response;
        if (response && response.status === 401) {
          // The API client is redirecting to the login
          return;
        }
        const code = response && response.data && response.data.code;
        setState({
          loading: false,
          uiConfig: null,
          error: {
            type: code === "not_authorized_ip" ? "ip" : "unreachable",
            message: response ? utils.getErrorMessage(e) : null,
          },
        });
      });
  };

  useEffect(() => {
    init();
  }, []);

  const isReady = !state.loading && !state.error && !!shell.app && !!shell.user;
  const isSectionVisible = (section) =>
    isReady && (state.uiConfig.visible_sections.includes("*") || state.uiConfig.visible_sections.includes(section));
  const showDashboards = isSectionVisible("dashboard");
  const showCollaboration = isSectionVisible("collaboration");

  useEffect(() => {
    if (showDashboards) {
      shell.loadDashboards();
    }
  }, [showDashboards]);
  useEffect(() => {
    if (showCollaboration) {
      shell.refreshFeedCount();
    }
  }, [showCollaboration, location.pathname]);

  if (state.error && state.error.type === "ip") {
    return <NotAuthorizedIPModal />;
  } else if (state.error) {
    return (
      <ApiUnreachable
        title={state.error.message ? t("The admin panel could not be loaded") : null}
        message={state.error.message}
        onRetry={init}
      />
    );
  } else if (!isReady) {
    return <PageLoader fixed="true" />;
  }

  const goTo = (e, path) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    navigate(path);
  };

  const firstSection = ["data", "dashboard", "collaboration", "settings"].find(isSectionVisible);

  return (
    <div className={`app-container${mobileMenuOpen ? " mobile-menu-open" : ""}`}>
      {/* Mobile burger button (visible only on small screens via CSS) */}
      <button
        type="button"
        aria-label={mobileMenuOpen ? t("Close menu") : t("Open menu")}
        className="mobile-menu-toggle"
        onClick={() => setMobileMenuOpen((v) => !v)}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      {/* Backdrop to close the menu */}
      <div className="mobile-menu-backdrop" onClick={() => setMobileMenuOpen(false)}></div>

      {/* Sidebar ----------------------------------------------------------------------- */}

      <ShellSidebar
        goTo={goTo}
        app={shell.app}
        uiConfig={state.uiConfig}
        currentUser={shell.user}
      />
      <CommandPalette goTo={goTo} app={shell.app} uiConfig={state.uiConfig} />
      <UpgradeDialog />

      {/* Main view --------------------------------------------------------------------- */}

      <Routes>
        {isSectionVisible("data") && (
          <Route
            path="data/*"
            element={<DataRoutes goTo={goTo} uiConfig={state.uiConfig} currentUser={shell.user} />}
          />
        )}
        {isSectionVisible("dashboard") && (
          <Route path="dashboard/*" element={<DashboardRoutes />} />
        )}
        {isSectionVisible("collaboration") && (
          <Route
            path="collaboration/:section"
            element={<CollaborationPage currentUser={shell.user} />}
          />
        )}
        {isSectionVisible("settings") && <Route path="settings/*" element={<SettingsRoutes />} />}
        <Route path="account" element={<AccountPage />} />
        <Route
          path="*"
          element={
            firstSection ? (
              <Navigate to={`/${firstSection}`} replace />
            ) : (
              <StatusScreen icon={ShieldX} title={t("Nothing to show yet")}>
                <p>{t("Your role does not give access to any section of this admin panel. Ask an admin to change it.")}</p>
              </StatusScreen>
            )
          }
        />
      </Routes>
    </div>
  );
};

export default AppShell;
