import React from "react";
import dayjs from "../helpers/dates";
import { X } from "lucide-react";
import { Avatar, Button, Tooltip } from "@/ui";

import useSharedFeedState from "./FeedState";
import activityHelper from "../helpers/activity";
import ActivityItem, { userName } from "./ActivityItem";
import Composer from "./Composer";
import Reactions from "./Reactions";
import MessageMenu, { isAuthor } from "./MessageMenu";
import { t, tn } from "@/i18n";

// Side panel of a conversation: the activity, its replies and a reply box
// Opened with feedState.setSelectedActivityId(id) from the feed and from the activity column of the item page
const ThreadPanel = ({ currentUser }) => {
  const feedState = useSharedFeedState();
  const activity = feedState.showSidePanel ? feedState.getSelectedActivity() : null;
  const close = () => feedState.setSelectedActivityId(null);

  React.useEffect(() => {
    if (!activity) {
      return undefined;
    }
    const onKeyDown = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [!!activity]);

  if (!activity) {
    return null;
  }

  const comments = activity.comments || [];

  return (
    <>
      <div className="fixed inset-0 z-[44] animate-fade-in bg-overlay/20" onClick={close} aria-hidden="true" />
      <aside
        role="dialog"
        aria-label={t("Conversation")}
        className="fixed bottom-0 end-0 top-0 z-[45] flex w-[440px] max-w-full animate-fade-in flex-col border-0 border-s border-solid border-border bg-background shadow-dialog"
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-0 border-b border-solid border-border px-4">
          <h2 className="m-0 text-sm font-semibold text-foreground">
            {activity.type === "thread" ? t("Conversation") : t("Activity")}
          </h2>
          <Tooltip label={t("Close (Esc)")}>
            <Button variant="ghost" size="icon-sm" aria-label={t("Close")} onClick={close}>
              <X aria-hidden="true" />
            </Button>
          </Tooltip>
        </div>
        <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
          <ol className="m-0 list-none p-0">
            <ActivityItem
              activity={activity}
              currentUser={currentUser}
              onReactionsChange={(reactions) => feedState.updateActivityReaction(activity._id, reactions)}
              onDelete={() => feedState.deleteActivity(activity._id)}
            />
          </ol>

          <div className="mb-3 mt-6 flex items-center gap-2">
            <h3 className="m-0 text-xs font-medium text-muted">
              {comments.length > 0 ? tn("{count} reply", "{count} replies", comments.length) : t("Replies")}
            </h3>
            <div className="h-px flex-1 bg-border" />
          </div>

          {comments.length === 0 ? (
            <div className="py-4 text-sm text-muted">{t("No reply yet. Be the first to answer.")}</div>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-4 p-0">
              {comments.map((comment) => {
                const name = userName(comment.user_id);
                const date = dayjs(comment.created_date);
                return (
                  <li key={comment._id} className="group/comment relative flex gap-2.5">
                    {isAuthor(comment.user_id, currentUser) && (
                      <MessageMenu
                        onDelete={() => feedState.deleteComment(activity._id, comment._id)}
                        className="absolute -top-0.5 end-0"
                      />
                    )}
                    <Avatar name={name} size="sm" tone="neutral" className="mt-px" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs leading-[22px] text-muted">
                        <span className="font-medium text-foreground">{name}</span>
                        <span aria-hidden="true"> · </span>
                        <Tooltip label={date.format(t("DD MMM YYYY, HH:mm"))}>
                          <time dateTime={date.toISOString()}>{date.fromNow()}</time>
                        </Tooltip>
                      </div>
                      <div
                        className="whitespace-pre-wrap text-sm text-foreground [overflow-wrap:anywhere] [&_.mention-label]:font-medium [&_.mention-label]:text-primary-hover"
                        // revealMentions escapes the user content, only the mentions are HTML
                        dangerouslySetInnerHTML={{ __html: activityHelper.revealMentions(comment.comment) }}
                      />
                      <div className="mt-1">
                        <Reactions
                          reactions={comment.reactions}
                          currentUser={currentUser}
                          onUpdate={(reactions) =>
                            feedState.updateCommentReaction(activity._id, comment._id, reactions)
                          }
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        <Composer
          className="shrink-0 border-0 border-t border-solid border-border p-4"
          placeholder={t("Reply, @ to mention…")}
          submitLabel={t("Reply")}
          onSubmit={(comment) =>
            feedState.sendComment(activity._id, { user_id: currentUser && currentUser._id, comment })
          }
        />
      </aside>
    </>
  );
};

export default ThreadPanel;
