import React from "react";
import dayjs from "../helpers/dates";
import { useNavigate } from "react-router";
import { Activity, Check, Eye, MessageSquare, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { Avatar, Button, Tooltip, cn } from "@/ui";

import activityHelper from "../helpers/activity";
import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import Reactions from "./Reactions";
import MessageMenu, { isAuthor } from "./MessageMenu";
import { appHref } from "../helpers/runtime";
import { t, tn, tx } from "@/i18n";

// One activity of the collaboration feed (data operation or conversation)
// context "feed": the collaboration page, the items are named and linked
// context "item": the activity column of an item page, the item is implicit ("updated this item")

const typeIcons = { create: Plus, update: Pencil, delete: Trash2, action: Zap, reveal: Eye, thread: MessageSquare };

export const userName = (user) =>
  user ? `${user.firstname || ""} ${user.lastname || ""}`.trim() || t("Unknown user") : t("Unknown user");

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
        // The space before the first item is in the sentence
        const separator = key > 0 ? ", " : "";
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
      {items.length > shown.length && (
        <span> {tn("and {count} more", "and {count} more", items.length - shown.length)}</span>
      )}
    </>
  );
};

// The sentence after the name of the user, one text per case: the order of the words changes with the language
const describe = (activity, context) => {
  const several = (activity.item_ids || []).length > 1;
  const model = modelsUtils.getName(activity.model_slug, several ? "plural" : "singular");
  const items = <ItemLinks activity={activity} />;
  const inFeed = context === "feed";

  if (activity.type === "action") {
    const action = <span className="font-medium text-foreground">{activity.action_code}</span>;
    if (inFeed) {
      return tx("launched {action} on the {model} {items}", { action, model, items });
    }
    return tx("launched {action}", { action });
  }
  // The masked value of a field was read (fields declared `access: 'reveal'`)
  if (activity.type === "reveal") {
    const names = (activity.fields || []).map((name) => modelsUtils.getFieldLabel(activity.model_slug, name));
    const fields = <span className="font-medium text-foreground">{names.join(", ") || t("a masked field")}</span>;
    if (inFeed) {
      return tx("revealed {fields} of the {model} {items}", { fields, model, items });
    }
    return tx("revealed {fields} of this item", { fields });
  }
  if (context === "item") {
    if (activity.type === "create") {
      return t("created this item");
    } else if (activity.type === "update") {
      return t("updated this item");
    } else if (activity.type === "delete") {
      return t("deleted this item");
    } else if (activity.type === "thread") {
      return t("started a conversation");
    }
    return t("did something");
  }
  if (activity.type === "create") {
    return tx("created the {model} {items}", { model, items });
  } else if (activity.type === "update") {
    return tx("updated the {model} {items}", { model, items });
  } else if (activity.type === "delete") {
    return tx("deleted the {model} {items}", { model, items });
  } else if (activity.type === "thread") {
    return tx("started a conversation about the {model} {items}", { model, items });
  }
  return t("did something");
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
  const date = dayjs(activity.created_date);
  const isThread = activity.type === "thread";
  const repliesCount = activity.comments ? activity.comments.length : 0;
  const TypeIcon = typeIcons[activity.type] || Activity;
  const compact = context === "item";
  const canDelete = !!onDelete && isThread && isAuthor(activity.user_id, currentUser);
  // Data operation nobody reacted to: its actions only show on hover, as a small toolbar
  const quiet = !isThread && repliesCount === 0 && !(activity.reactions && activity.reactions.length) && !onMarkAsRead;

  return (
    <li className="group/activity relative flex gap-2.5">
      {canDelete && <MessageMenu kind="conversation" onDelete={onDelete} className="absolute -top-0.5 end-0" />}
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
            canDelete && "pe-7"
          )}
        >
          <span className="font-medium text-foreground">{name}</span> {describe(activity, context)}
          <span aria-hidden="true"> · </span>
          <Tooltip label={date.format(t("DD MMM YYYY, HH:mm"))}>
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
                ? "absolute -top-1 end-0 rounded-md border border-solid border-border bg-background p-0.5 opacity-0 shadow-popover focus-within:opacity-100 group-hover/activity:opacity-100 [@media(hover:none)]:hidden"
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
                {repliesCount > 0 ? tn("{count} reply", "{count} replies", repliesCount) : t("Reply")}
              </button>
            )}
            {onMarkAsRead && (
              <Button variant="ghost" size="sm" className="ms-auto" onClick={() => onMarkAsRead(activity)}>
                <Check aria-hidden="true" />
                {t("Mark as read")}
              </Button>
            )}
          </div>
        )}
      </div>
    </li>
  );
};

export default ActivityItem;
