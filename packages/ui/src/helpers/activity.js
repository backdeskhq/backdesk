import api from "./api";

const activityUtils = {
  getActivities(urlParams) {
    // Legacy format of the feed query string: key=value pairs as they are
    const queryString = Object.keys(urlParams)
      .map((key) => key + "=" + urlParams[key])
      .join("&");
    return api.get(`/app/feed?${queryString}`);
  },

  getFeedUpdates() {
    return api.get("/app/feed_updates");
  },

  markActivityAsRead(activityId) {
    return api.post("/app/mark_activity_as_read", { activity_id: activityId });
  },

  // Comments and discussions only: the server writes the data operations (create, update, delete, action) itself
  postActivity(postData) {
    return api.post("/app/feed", postData);
  },

  // Only the author of a conversation can delete it (with its comments)
  deleteActivity(activityId) {
    return api.delete(`/app/feed/${activityId}`);
  },

  putActivity(activityId, postData) {
    return api.put(`/app/feed/${activityId}`, { data: postData });
  },

  extractUserMentions(comment) {
    let regex = /@\[.+?\]\(.+?\)/gm;
    let displayRegex = /@\[.+?\]/g;
    let idRegex = /\(.+?\)/g;
    let matches = comment.match(regex);
    let arr = [];

    matches &&
      matches.forEach((m) => {
        let id = m.match(idRegex)[0].replace("(", "").replace(")", "");
        let display = m.match(displayRegex)[0].replace("@[", "").replace("]", "");
        arr.push({ id, display });
      });

    return arr;
  },

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  // Returns an HTML string where the user content is escaped, only the mention links are real HTML
  revealMentions(comment) {
    if (!comment) {
      return "";
    }

    let regex = /@\[.+?\]\(.+?\)/gm;
    let displayRegex = /@\[.+?\]/g;
    let idRegex = /\(.+?\)/g;
    let matches = comment.match(regex);
    let arr = [];

    matches &&
      matches.forEach((m) => {
        let id = m.match(idRegex)[0].replace("(", "").replace(")", "");
        let display = m.match(displayRegex)[0].replace("@[", "").replace("]", "");
        arr.push({ id, display });
      });

    let newComment = comment.split(regex);

    let output = "";
    for (let i = 0; i < newComment.length; i++) {
      const c = this.escapeHtml(newComment[i]);
      if (i === newComment.length - 1) {
        output += c;
      } else {
        output += c + `<a class="mention-label">@${this.escapeHtml(arr[i].display)}</a>`;
      }
    }

    return output;
  },
};

export default activityUtils;
