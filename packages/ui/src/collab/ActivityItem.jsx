import React from "react";
import moment from "moment";
import { useNavigate } from "react-router";
import { Activity, Check, Eye, MessageSquare, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { Avatar, Button, Tooltip, cn } from "@/ui";

import activityHelper from "../helpers/activity";
import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import Reactions from "./Reactions";
import MessageMenu, { isAuthor } from "./MessageMenu";
import { appHref } from "../helpers/runtime";

// One activity of the collaboration feed (data operation or conversation)
// context "feed": the collaboration page, the items are named and linked
// context "item": the activity column of an item page, the item is implicit ("updated this item")

const typeIcons = { create: Plus, update: Pencil, delete: Trash2, action: Zap, reveal: Eye, thread: MessageSquare };

export const userName = (user) =>
  user ? `${user.firstname || ""} ${user.lastname || ""}`.trim() || "Unknown user" : "Unknown user";

// Links to the items of an activity (they are not links anymore once deleted, or when the model is not visible)
const ItemLinks = ({ activity }) => {
  const navigate = useNavigate();
  const items = activity.item_ids || [];
  const shown = items.slice(0, 3);

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      {shown.map((item, key) => {
        const value = item && item.value ? item.value : item;
        const label = item && item.label ? item.label : value;
        const separator = key > 0 ? ", " : " ";
        // Deleted items, and items of a model the user cannot see (hidden by their team, or removed)
        if (activity.type === "delete" || !cacheHelper.getModelConfig(activity.model_slug)) {
          return (
            <React.Fragment key={key}>
              {separator}
              <span className="font-medium text-foreground">{String(label)}</span>
            </React.Fragment>
          );
        }
        const path = modelsUtils.getModelItemPath(activity.model_slug, value);
        return (
          <React.Fragment key={key}>
            {separator}
            <a
              href={appHref(path)}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  navigate(path);
                }
              }}
              className="font-medium text-foreground no-underline hover:text-primary-hover hover:underline"
            >
              {String(label)}
            </a>
          </React.Fragment>
        );
      })}
      {items.length > shown.length && <span> and {items.length - shown.length} more</span>}
    </>
  );
};

const describe = (activity, context) => {
  const several = (activity.item_ids || []).length > 1;
  const modelName = modelsUtils.getName(activity.model_slug, several ? "plural" : "singular");
  const verb = {
    create: "created",
    update: "updated",
    delete: "deleted",
    thread: context === "item" ? "started a conversation" : "started a conversation about",
  }[activity.type];

  if (activity.type === "action") {
    return (
      <>
        launched <span className="font-medium text-foreground">{activity.action_code}</span>
        {context === "feed" && (
          <>
            {" "}
            on the {modelName}
            <ItemLinks activity={activity} />
          </>
        )}
      </>
    );
  }
  // The masked value of a field was read (fields declared `access: 'reveal'`)
  if (activity.type === "reveal") {
    const names = (activity.fields || []).map((name) => modelsUtils.getFieldLabel(activity.model_slug, name));
    return (
      <>
        revealed <span className="font-medium text-foreground">{names.join(", ") || "a masked field"}</span>
        {context === "feed" ? (
          <>
            {" "}
            of the {modelName}
            <ItemLinks activity={activity} />
          </>
        ) : (
          " of this item"
        )}
      </>
    );
  }
  if (!verb) {
    return "did something";
  }
  if (context === "item") {
    return activity.type === "thread" ? verb : `${verb} this item`;
  }
  return (
    <>
      {verb} the {modelName}
      <ItemLinks activity={activity} />
    </>
  );
};

// onDelete: deletes the conversation, offered to its author only
const ActivityItem = ({
  activity,
  context = "feed",
  currentUser,
  onReactionsChange,
  onOpenThread,
  onMarkAsRead,
  onDelete,
}) => {
  const name = userName(activity.user_id);
  const date = moment(activity.created_date);
  const isThread = activity.type === "thread";
  const repliesCount = activity.comments ? activity.comments.length : 0;
  const TypeIcon = typeIcons[activity.type] || Activity;
  const compact = context === "item";
  const canDelete = !!onDelete && isThread && isAuthor(activity.user_id, currentUser);
  // Data operation nobody reacted to: its actions only show on hover, as a small toolbar
  const quiet = !isThread && repliesCount === 0 && !(activity.reactions && activity.reactions.length) && !onMarkAsRead;

  return (
    <li className="group/activity relative flex gap-2.5">
      {canDelete && <MessageMenu kind="conversation" onDelete={onDelete} className="absolute -top-0.5 right-0" />}
      {isThread ? (
        <Avatar name={name} size="sm" tone="soft" className="mt-px" />
      ) : (
        <span
          className="mt-px flex size-[22px] shrink-0 items-center justify-center rounded-full bg-fill text-muted"
          aria-hidden="true"
        >
          <TypeIcon className="size-3" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "text-muted",
            compact ? "text-xs leading-[22px]" : "text-sm leading-[22px]",
            canDelete && "pr-7"
          )}
        >
          <span className="font-medium text-foreground">{name}</span> {describe(activity, context)}
          <span aria-hidden="true"> · </span>
          <Tooltip label={date.format("DD MMM YYYY, HH:mm")}>
            <time dateTime={date.toISOString()} className="whitespace-nowrap">
              {date.fromNow()}
            </time>
          </Tooltip>
        </div>
        {isThread && (
          <div
            className="mt-1.5 whitespace-pre-wrap rounded-lg border border-solid border-border bg-background px-3 py-2 text-sm text-foreground [overflow-wrap:anywhere] [&_.mention-label]:font-medium [&_.mention-label]:text-primary-hover"
            // revealMentions escapes the user content, only the mentions are HTML
            dangerouslySetInnerHTML={{ __html: activityHelper.revealMentions(activity.thread_content) }}
          />
        )}
        {(onReactionsChange || onOpenThread || onMarkAsRead) && (
          <div
            className={cn(
              "flex flex-wrap items-center gap-2",
              quiet
                ? "absolute -top-1 right-0 rounded-md border border-solid border-border bg-background p-0.5 opacity-0 shadow-popover focus-within:opacity-100 group-hover/activity:opacity-100 [@media(hover:none)]:hidden"
                : "mt-1.5"
            )}
          >
            {onReactionsChange && (
              <Reactions reactions={activity.reactions} currentUser={currentUser} onUpdate={onReactionsChange} />
            )}
            {onOpenThread && (isThread || repliesCount > 0 || !compact) && (
              <button
                type="button"
                onClick={() => onOpenThread(activity)}
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded border-0 bg-transparent px-1 font-sans text-xs text-muted hover:bg-fill hover:text-foreground"
              >
                <MessageSquare className="size-3" aria-hidden="true" />
                {repliesCount > 0 ? `${repliesCount} ${repliesCount > 1 ? "replies" : "reply"}` : "Reply"}
              </button>
            )}
            {onMarkAsRead && (
              <Button variant="ghost" size="sm" className="ml-auto" onClick={() => onMarkAsRead(activity)}>
                <Check aria-hidden="true" />
                Mark as read
              </Button>
            )}
          </div>
        )}
      </div>
    </li>
  );
};

export default ActivityItem;
