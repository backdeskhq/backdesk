import React from "react";
import { useBetween } from "use-between";
import api from "../helpers/api";
import activityUtils from "../helpers/activity";

// State shared between the app shell (sidebar, command palette) and the screens:
// - the app (name and logo of the back-office), the current user and the license, as returned by the bootstrap
//   and updated by the settings pages without a reload
// - dashboards list (declared in the `dashboards` option of the server)
// - collaboration counters displayed in the sidebar
// - command palette visibility
const useShellState = () => {
  const [app, setApp] = React.useState(null);
  const [user, setUser] = React.useState(null);
  const [license, setLicense] = React.useState(null);
  const [dashboards, setDashboards] = React.useState([]);
  const [dashboardsLoaded, setDashboardsLoaded] = React.useState(false);
  const [feedCount, setFeedCount] = React.useState(null);
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  const loadDashboards = React.useCallback(() => {
    return api
      .get("/app/dashboards")
      .then(({ dashboards: list }) => {
        setDashboards(list || []);
        setDashboardsLoaded(true);
      })
      .catch((err) => {
        console.log("===err", err);
        setDashboardsLoaded(true);
      });
  }, []);

  const refreshFeedCount = React.useCallback(() => {
    return activityUtils
      .getFeedUpdates()
      .then((response) => setFeedCount(response.count))
      .catch((err) => console.log("===err", err));
  }, []);

  // An activity of the "Updates" list has been read
  const decreaseUpdatesCount = React.useCallback(() => {
    setFeedCount((count) => (count && count.updates ? { ...count, updates: count.updates - 1 } : count));
  }, []);

  return {
    app,
    setApp,
    user,
    setUser,
    license,
    setLicense,
    dashboards,
    dashboardsLoaded,
    loadDashboards,
    feedCount,
    refreshFeedCount,
    decreaseUpdatesCount,
    paletteOpen,
    setPaletteOpen,
  };
};

export const useShell = () => useBetween(useShellState);

// Dashboards ordered as in the sidebar (by "order" key when it exists)
export const orderDashboards = (dashboards) => {
  if (!dashboards.find((d) => d.order)) {
    return dashboards;
  }
  return [...dashboards].sort((a, b) => ((a.order || 0) > (b.order || 0) ? 1 : -1));
};
