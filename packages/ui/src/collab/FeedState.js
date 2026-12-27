import React from "react";
import { useBetween } from "use-between";
import _ from "lodash";
import activityHelper from "../helpers/activity";
import modelsUtils from "../helpers/models";

const useFeedState = () => {
  const [_refs, _setRefs] = React.useState({}); // do not reset (use as cache)
  const [_config, _setConfig] = React.useState(null);
  const [_loading, _setLoading] = React.useState(true);
  const [_loadingMore, _setLoadingMore] = React.useState(false);
  const [_showSidePanel, _setShowSidePanel] = React.useState(false);
  const [_hasMore, _setHasMore] = React.useState(false);
  const [_activities, _setActivities] = React.useState([]);
  const [_selectedActivityId, _setSelectedActivityId] = React.useState(null);
  // Last page loaded, and whether it brought activities not displayed yet
  const [_page, _setPage] = React.useState(0);
  const [_pageAddedSome, _setPageAddedSome] = React.useState(true);
  // Number of the last request: the answer of a previous one (other section or item) is ignored
  const requestRef = React.useRef(0);

  // append: next activities added to the list (loadMore), otherwise the list is replaced
  const loadFeed = (config, append = false) => {
    const request = ++requestRef.current;

    // Save current config
    _setConfig(config);

    if (append) {
      _setLoadingMore(true);
    } else {
      _setLoading(true);
    }

    // Fetch activities
    activityHelper
      .getActivities(config)
      .then(async ({ activities }) => {
        const [, refActivities] = await getFeedModelRefs(activities);
        if (request !== requestRef.current) {
          return;
        }
        const activitiesToPush = refActivities || activities;

        // Next pages: the activities already displayed are skipped (the pages move when some are read or deleted)
        const displayedIds = new Set(_activities.map((a) => a._id));
        _setPageAddedSome(!append || activitiesToPush.some((a) => !displayedIds.has(a._id)));
        _setActivities((prev) => {
          if (!append) {
            return activitiesToPush;
          }
          const displayed = new Set(prev.map((a) => a._id));
          return [...prev, ...activitiesToPush.filter((a) => !displayed.has(a._id))];
        });
        _setPage(config.page);
        _setHasMore(activities.length === 20);
      })
      .catch(() => {
        // TODO
      })
      .finally(() => {
        if (request === requestRef.current) {
          _setLoading(false);
          _setLoadingMore(false);
        }
      });
  };

  // Page of the first activity not displayed yet. The activities read or deleted are not in the pages anymore:
  // a page already loaded is loaded again to get the ones that moved up into it, unless it brought nothing new
  const loadMore = () => {
    if (_config) {
      const page = Math.floor(_activities.length / 20) + 1;
      loadFeed({ ..._config, page: page <= _page && !_pageAddedSome ? _page + 1 : page }, true);
    }
  };

  const getActivitiesWithRef = (activities, refs) => {
    const refActivities = activities.map((act) => {
      const itemIds = act.item_ids.map((itemId) => {
        const ref = refs[act.model_slug][itemId];
        return ref ? ref : itemId;
      });
      return { ...act, item_ids: itemIds };
    });

    return refActivities;
  };

  const getFeedModelRefs = (activities) => {
    return new Promise((resolve, reject) => {
      try {
        const toFetch = {};

        // Model and ids to fetch
        activities.forEach((activity) => {
          activity.item_ids.forEach((item_id) => {
            if (!_refs[activity.model_slug] || !_refs[activity.model_slug][item_id]) {
              if (toFetch[activity.model_slug]) {
                toFetch[activity.model_slug].push(item_id);
              } else {
                toFetch[activity.model_slug] = [item_id];
              }
            }
          });
        });

        if (Object.keys(toFetch).length > 0) {
          // Build queries
          const queries = [];
          Object.keys(toFetch).map((modelSlug) => {
            queries.push(modelsUtils.getModelRefs(modelSlug, toFetch[modelSlug]));
          });

          Promise.all(queries)
            .catch((err) => {
              resolve([err, activities]);
            })
            .then((data) => {
              const newRefs = { ..._refs };
              Object.keys(toFetch).map((modelSlug, key) => {
                data[key].data.map((item) => {
                  if (newRefs[modelSlug]) {
                    newRefs[modelSlug][item.value] = {
                      value: item.value,
                      label: item.label,
                    };
                  } else {
                    newRefs[modelSlug] = {
                      [item.value]: {
                        value: item.value,
                        label: item.label,
                      },
                    };
                  }
                });
              });

              // Update refs
              _setRefs(newRefs);

              const refActivities = getActivitiesWithRef(activities, newRefs);
              resolve([null, refActivities]);
            });
        } else {
          const refActivities = getActivitiesWithRef(activities, _refs);
          resolve([null, refActivities]);
        }
      } catch (err) {
        console.log("===err", err);
        resolve([err, activities]);
      }
    });
  };

  const reload = () => {
    if (_config) {
      loadFeed({ ..._config, page: 1 });
    }
  };

  const getSelectedActivity = () => {
    return _activities.find((a) => a._id === _selectedActivityId);
  };

  const setSelectedActivityId = (id) => {
    if (id) {
      _setShowSidePanel(true);
      _setSelectedActivityId(id);
    } else {
      _setShowSidePanel(false);
    }
  };

  const updateActivityReaction = (activityId, reactions) => {
    const match = _activities.find((a) => a._id === activityId);
    if (!match || !match.reactions) {
      return;
    }

    let action = "remove-reaction";
    let diff = _.differenceWith(match.reactions, reactions, _.isEqual);

    if (reactions.length > match.reactions.length) {
      action = "add-reaction";
      diff = _.differenceWith(reactions, match.reactions, _.isEqual);
    }

    const updateReq = {
      type: action,
      reaction: diff[0],
    };

    // Update in the database
    activityHelper.putActivity(activityId, updateReq);

    // Update in state
    const newActivitiesList = _activities.map((a) => {
      return a._id === activityId ? { ...a, reactions } : a;
    });

    _setActivities(newActivitiesList);
  };

  const updateCommentReaction = (activityId, commentId, reactions) => {
    const match = _activities.find((a) => a._id === activityId);
    if (!match || !match.comments) {
      return;
    }

    const matchComment = match.comments.find((c) => c._id === commentId);
    if (!matchComment || !matchComment.reactions) {
      return;
    }

    let action = "remove-comment-reaction";
    let diff = _.differenceWith(matchComment.reactions, reactions, _.isEqual);

    if (reactions.length > matchComment.reactions.length) {
      action = "add-comment-reaction";
      diff = _.differenceWith(reactions, matchComment.reactions, _.isEqual);
    }

    const updateReq = {
      type: action,
      comment_id: commentId,
      reaction: diff[0],
    };

    // Update in the database
    activityHelper.putActivity(activityId, updateReq);

    // Update in state
    const newActivitiesList = _activities.map((act) => {
      return act._id === activityId
        ? {
            ...act,
            comments: act.comments.map((com) => {
              return com._id === commentId ? { ...com, reactions } : com;
            }),
          }
        : act;
    });

    _setActivities(newActivitiesList);
  };

  const markActivityAsRead = (activityId) => {
    const remaining = _activities.filter((a) => a._id !== activityId);
    _setActivities(remaining);

    // Update in the database, then load the next activities if the last displayed one has been read
    activityHelper
      .markActivityAsRead(activityId)
      .then(() => remaining.length === 0 && _hasMore && reload())
      .catch(() => {});
  };

  const sendComment = (activityId, data) => {
    const mentionnedUsers = activityHelper.extractUserMentions(data.comment);
    const mentionnedUsersIds = _.uniq(mentionnedUsers.map((u) => u.id));

    // Request params
    const updateReq = {
      type: "comment",
      comment: data.comment,
      mentioned_users: mentionnedUsersIds,
      // subscribed_users: subscribedUsers
    };

    // Update in the database
    return activityHelper.putActivity(activityId, updateReq).then((response) => {
      pushNewComment(activityId, response.comment);
      return "promise_success";
    });
  };

  // Only the author of a comment can delete it
  const deleteComment = (activityId, commentId) => {
    return activityHelper.putActivity(activityId, { type: "delete-comment", comment_id: commentId }).then(() => {
      _setActivities((prev) =>
        prev.map((a) => {
          return a._id === activityId ? { ...a, comments: (a.comments || []).filter((c) => c._id !== commentId) } : a;
        })
      );
    });
  };

  // Only the author of a conversation can delete it
  const deleteActivity = (activityId) => {
    return activityHelper.deleteActivity(activityId).then(() => {
      if (_selectedActivityId === activityId) {
        _setShowSidePanel(false);
      }
      _setActivities((prev) => prev.filter((a) => a._id !== activityId));
      // The last displayed activity has been deleted: load the next ones
      if (_hasMore && _activities.every((a) => a._id === activityId)) {
        reload();
      }
    });
  };

  const pushNewComment = (activityId, newComment) => {
    _setActivities(
      _activities.map((a) => {
        return a._id === activityId ? { ...a, comments: [...a.comments, newComment] } : a;
      })
    );
  };

  const reset = () => {
    requestRef.current++;
    _setPage(0);
    _setPageAddedSome(true);
    _setConfig(null);
    _setLoading(true);
    _setLoadingMore(false);
    _setHasMore(false);
    _setActivities([]);
    _setSelectedActivityId(null);
  };

  return {
    loading: _loading,
    loadingMore: _loadingMore,
    hasMore: _hasMore,
    activities: _activities,

    showSidePanel: _showSidePanel,

    updateActivityReaction,
    updateCommentReaction,
    markActivityAsRead,

    sendComment,
    pushNewComment,
    deleteComment,
    deleteActivity,

    selectedActivityId: _selectedActivityId,
    getSelectedActivity,
    setSelectedActivityId,

    loadFeed,
    loadMore,
    reload,
    reset,
  };
};

const useSharedFeedState = () => useBetween(useFeedState);

export default useSharedFeedState;
