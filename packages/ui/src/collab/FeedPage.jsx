import React from "react";
import dayjs from "../helpers/dates";
import _ from "lodash";
import { useNavigate } from "react-router";
import { Activity, AtSign, Database, Inbox, Loader2, MessagesSquare } from "lucide-react";
import { SegmentButton } from "@/ui";

import useSharedFeedState from "./FeedState";
import { EmptyState } from "../layout/EmptyState";
import ActivityItem from "./ActivityItem";
import { msg, t } from "@/i18n";

// Collaboration page: activities of the project grouped by day, loaded page by page while scrolling

const emptyStates = {
  updates: {
    icon: Inbox,
    title: msg("You're all caught up"),
    description: msg("New activity on the items you follow and the conversations you are in shows up here."),
  },
  mentions: {
    icon: AtSign,
    title: msg("No mention yet"),
    description: msg("When a teammate mentions you with @ in a conversation, it shows up here."),
  },
  discussions: {
    icon: MessagesSquare,
    title: msg("No conversation yet"),
    description: msg("Start a conversation from the Activity panel of any item."),
  },
  data: {
    icon: Database,
    title: msg("No data operation yet"),
    description: msg("Creations, updates, deletions and actions made from the admin panel show up here."),
  },
  all: {
    icon: Activity,
    title: msg("No activity yet"),
    description: msg("Data operations and conversations of your team show up here."),
  },
};

// "Today", "Yesterday", "Monday", "Last week", "Two weeks ago", "Older"
const groupKey = (date) => {
  const days = dayjs().startOf("day").diff(dayjs(date).startOf("day"), "days");
  if (days < 7) {
    return days;
  } else if (days < 14) {
    return 7;
  } else if (days < 21) {
    return 14;
  }
  return 100;
};

const groupTitle = (key, firstDate) => {
  if (key === 0) {
    return t("Today");
  } else if (key === 1) {
    return t("Yesterday");
  } else if (key < 7) {
    // The format is a text too: the day comes before the month in French
    return dayjs(firstDate).format(t("dddd, MMMM D"));
  } else if (key === 7) {
    return t("Last week");
  } else if (key === 14) {
    return t("Two weeks ago");
  }
  return t("Older");
};

// sections: [{ value, label, active, path }] shown as pills on small screens (the sidebar is hidden there)
const FeedPage = ({ filter, currentUser, onMarkedAsRead, sections = [] }) => {
  const feedState = useSharedFeedState();
  const navigate = useNavigate();
  const sentinelRef = React.useRef(null);
  const section = filter ? filter.section : "all";

  React.useEffect(() => {
    feedState.reset();
    feedState.loadFeed({ ...filter, page: 1 });
  }, [section]);

  React.useEffect(() => () => feedState.reset(), []);

  const canLoadMore = !feedState.loading && !feedState.loadingMore && feedState.hasMore;
  const loadMore = () => feedState.loadMore();

  // Next page when the end of the list becomes visible
  React.useEffect(() => {
    if (!canLoadMore || !sentinelRef.current || !window.IntersectionObserver) {
      return undefined;
    }
    const observer = new window.IntersectionObserver((entries) => entries[0].isIntersecting && loadMore());
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [canLoadMore, feedState.activities.length]);

  const markAsRead = (activity) => {
    feedState.markActivityAsRead(activity._id);
    if (onMarkedAsRead) {
      onMarkedAsRead();
    }
  };

  const groups = _.groupBy(feedState.activities, (activity) => groupKey(activity.created_date));
  const groupKeys = Object.keys(groups)
    .map(Number)
    .sort((a, b) => a - b);
  const empty = emptyStates[section] || emptyStates.all;

  return (
    <div className="mx-auto w-full max-w-[760px] px-6 pb-12 pt-6 max-sm:px-4">
      {sections.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-1 lg:hidden" role="group" aria-label={t("Collaboration sections")}>
          {sections.map((s) => (
            <SegmentButton key={s.value} active={s.active} onClick={() => navigate(s.path)}>
              {s.label}
            </SegmentButton>
          ))}
        </div>
      )}

      {feedState.loading ? (
        <div className="flex flex-col gap-5" aria-busy="true" aria-label={t("Loading")}>
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="flex gap-2.5">
              <div className="size-[22px] animate-pulse rounded-full bg-fill" />
              <div className="flex-1">
                <div
                  className="h-3 animate-pulse rounded-sm bg-fill"
                  style={{ width: `${40 + ((row * 23) % 4) * 12}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : feedState.activities.length === 0 ? (
        <EmptyState icon={empty.icon} title={t(empty.title)} description={t(empty.description)} />
      ) : (
        <>
          {groupKeys.map((key) => (
            <section key={key} className="mb-7">
              <h2 className="m-0 mb-3 text-xs font-medium text-muted">
                {groupTitle(key, groups[key][0].created_date)}
              </h2>
              <ol className="m-0 flex list-none flex-col gap-4 p-0">
                {groups[key].map((activity) => (
                  <ActivityItem
                    key={activity._id}
                    activity={activity}
                    currentUser={currentUser}
                    onReactionsChange={(reactions) => feedState.updateActivityReaction(activity._id, reactions)}
                    onDelete={() => feedState.deleteActivity(activity._id)}
                    onOpenThread={(a) => feedState.setSelectedActivityId(a._id)}
                    onMarkAsRead={section === "updates" ? markAsRead : undefined}
                  />
                ))}
              </ol>
            </section>
          ))}
          <div ref={sentinelRef} className="flex h-10 items-center justify-center text-xs text-muted">
            {feedState.loadingMore ? (
              <Loader2 className="size-4 animate-spin" aria-label={t("Loading more")} />
            ) : feedState.hasMore ? (
              <button
                type="button"
                onClick={loadMore}
                className="cursor-pointer border-0 bg-transparent font-sans text-xs text-muted hover:text-foreground"
              >
                {t("Load more")}
              </button>
            ) : (
              t("You've reached the beginning")
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default FeedPage;
