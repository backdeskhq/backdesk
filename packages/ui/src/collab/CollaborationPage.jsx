import React from "react";
import { useParams } from "react-router";

import ThreadPanel from "./ThreadPanel";
import cacheHelper from "../helpers/cache";
import { useShell } from "../shell/useShell";
import { collaborationPages } from "../shell/Sidebar";
import { Page, PageBody, PageHeader } from "../layout/PageHeader";
import FeedPage from "./FeedPage";

// Hooks
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const pageFilters = {
  all: { section: "all" },
  data: { section: "data" },
  discussions: { section: "discussions" },
  mentions: { section: "mentions" },
  validation: { section: "to_validate" },
  updates: { section: "updates" },
};

const CollaborationPage = (props) => {
  const params = useParams();
  const [, setDocTitle] = useDocumentTitle();
  const shell = useShell();
  const app = cacheHelper.get("app");
  const section = params.section;
  const page = collaborationPages.find((p) => p.value === section);

  React.useEffect(() => {
    setDocTitle(`${app.name} › Collaboration`);
  }, []);

  const baseUrl = "/collaboration";

  return (
    <>
      <Page>
        <PageHeader crumbs={[{ label: "Collaboration" }, { label: page ? page.label : "Activities" }]} />
        <PageBody>
          <FeedPage
            filter={pageFilters[section] || pageFilters.all}
            currentUser={props.currentUser}
            onMarkedAsRead={() => shell.decreaseUpdatesCount()}
            sections={collaborationPages.map((p) => ({
              value: p.value,
              label: p.label,
              active: p.value === section,
              path: `${baseUrl}/${p.value}`,
            }))}
          />
        </PageBody>
      </Page>
      <ThreadPanel currentUser={props.currentUser} />
    </>
  );
};

export default CollaborationPage;
