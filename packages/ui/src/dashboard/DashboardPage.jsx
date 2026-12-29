import React from "react";
import { useNavigate, useParams } from "react-router";

import api from "../helpers/api";
import Grid from "./Grid";
import { Page, PageHeader } from "../layout/PageHeader";
import { DashboardBody } from "./DashboardBody";
import { t } from "@/i18n";

// A dashboard, read only: its charts and lists are declared in the `dashboards` option of the server
const DashboardPage = () => {
  const navigate = useNavigate();
  const params = useParams();
  const dashboardCode = params.dashslug;
  const [state, _setState] = React.useState({ loading: true, dashboard: null });
  const setState = (data) => _setState((prev) => ({ ...prev, ...data }));

  React.useEffect(() => {
    setState({ loading: true });
    api
      .get(`/app/dashboards/${dashboardCode}`)
      .then(({ dashboard }) => {
        setState({ dashboard, loading: false });
      })
      .catch(() => {
        // Unknown dashboard: back to the dashboards home
        navigate(`/dashboard`);
      });
  }, [dashboardCode]);

  return (
    <Page>
      <PageHeader crumbs={[{ label: t("Dashboards") }, { label: state.loading ? "…" : state.dashboard.name }]} />
      <DashboardBody>
        {!state.loading && <Grid targetType="dashboard" targetId={state.dashboard._id} />}
      </DashboardBody>
    </Page>
  );
};

export default DashboardPage;
