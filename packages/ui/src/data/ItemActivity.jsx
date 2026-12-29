import React from "react";
import _ from "lodash";
import { X } from "lucide-react";
import { Button, Tooltip } from "@/ui";
import { t } from "@/i18n";

import activityHelper from "../helpers/activity";
import useSharedFeedState from "../collab/FeedState";
import ActivityItem from "../collab/ActivityItem";
import Composer from "../collab/Composer";

// Activity of an item: history, conversations and a comment box.
// The replies of a conversation open in the thread panel (src/collab/ThreadPanel.js)
// variant "column": right column of the large screens (own scroll, comment box at the bottom)
// variant "inline": content of the Activity tab of the smaller screens (natural height)
const ItemActivity = ({ modelSlug, itemId, currentUser, variant = "column", onClose }) => {
  const feedState = useSharedFeedState();
  const config = { section: "model", model: modelSlug, model_item_id: itemId };
  const isColumn = variant === "column";

  React.useEffect(() => {
    feedState.loadFeed({ ...config, page: 1 });
    return () => feedState.reset();
  }, [modelSlug, itemId]);

  const loadMore = () => feedState.loadMore();

  // A comment on the item starts a conversation about it
  const startConversation = (comment) =>
    activityHelper
      .postActivity({
        type: "thread",
        thread_content: comment,
        model_slug: modelSlug,
        item_ids: [itemId],
        mentioned_users: _.uniq(activityHelper.extractUserMentions(comment).map((u) => u.id)),
      })
      .then(() => feedState.reload());

  const feed = feedState.loading ? (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label={t("Loading")}>
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex gap-2.5">
          <div className="size-[22px] animate-pulse rounded-full bg-fill" />
          <div className="h-3 flex-1 animate-pulse rounded-sm bg-fill" />
        </div>
      ))}
    </div>
  ) : feedState.activities.length === 0 ? (
    <div className="py-6 text-center text-sm text-muted">
      {t("No activity yet.")}
      <br />
      {t("Start a conversation about this item below.")}
    </div>
  ) : (
    <>
      <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
        {feedState.activities.map((activity) => (
          <ActivityItem
            key={activity._id}
            activity={activity}
            context="item"
            currentUser={currentUser}
            onReactionsChange={(reactions) => feedState.updateActivityReaction(activity._id, reactions)}
            onDelete={() => feedState.deleteActivity(activity._id)}
            onOpenThread={(a) => feedState.setSelectedActivityId(a._id)}
          />
        ))}
      </ol>
      {feedState.hasMore && (
        <Button variant="ghost" size="sm" className="mt-3" disabled={feedState.loadingMore} onClick={loadMore}>
          {feedState.loadingMore ? t("Loading…") : t("Show older activity")}
        </Button>
      )}
    </>
  );

  if (!isColumn) {
    return (
      <section aria-label={t("Activity")} className="max-w-[900px]">
        {feed}
        <Composer className="mt-5" onSubmit={startConversation} />
      </section>
    );
  }

  return (
    <aside
      aria-label={t("Activity")}
      className="flex w-[340px] shrink-0 flex-col border-0 border-s border-solid border-border bg-sidebar/40"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-0 border-b border-solid border-border px-4">
        <h2 className="m-0 text-sm font-semibold text-foreground">{t("Activity")}</h2>
        {onClose && (
          <Tooltip label={t("Hide the activity")}>
            <Button variant="ghost" size="icon-sm" aria-label={t("Hide the activity")} onClick={onClose}>
              <X aria-hidden="true" />
            </Button>
          </Tooltip>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-4 py-4">{feed}</div>
      <Composer className="shrink-0 border-0 border-t border-solid border-border p-4" onSubmit={startConversation} />
    </aside>
  );
};

export default ItemActivity;
