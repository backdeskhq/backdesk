import React from "react";
import _ from "lodash";
import { SmilePlus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger, Tooltip, cn } from "@/ui";

import { t } from "@/i18n";

// Emoji reactions of an activity or of a comment
// reactions: [{ user_id, emoji_code }]; onUpdate(newReactions) saves them

const emojisList = [
  { emoji: "👍", code: "128077" },
  { emoji: "👎", code: "128078" },
  { emoji: "😊", code: "128522" },
  { emoji: "😀", code: "128512" },
  { emoji: "😕", code: "128533" },
  { emoji: "✅", code: "9989" },
];

const Reactions = ({ reactions, currentUser, onUpdate }) => {
  const [open, setOpen] = React.useState(false);
  const list = reactions || [];
  const userId = currentUser && currentUser._id;

  const toggle = (emojiCode, onlyAdd = false) => {
    setOpen(false);
    const existing = list.find((r) => r.user_id === userId && r.emoji_code === emojiCode);
    if (existing && onlyAdd) {
      return;
    }
    onUpdate(
      existing
        ? list.filter((r) => r.user_id !== userId || r.emoji_code !== emojiCode)
        : list.concat({ user_id: userId, emoji_code: emojiCode })
    );
  };

  // One pill per emoji, the most used first
  const grouped = _.orderBy(
    Object.values(
      list.reduce((acc, r) => {
        acc[r.emoji_code] = acc[r.emoji_code] || { code: r.emoji_code, userIds: [] };
        acc[r.emoji_code].userIds.push(r.user_id);
        return acc;
      }, {})
    ),
    (group) => group.userIds.length,
    "desc"
  );

  return (
    <div className="flex flex-wrap items-center gap-1">
      {grouped.map((group) => {
        const emoji = emojisList.find((e) => e.code === group.code);
        if (!emoji) {
          return null;
        }
        const mine = group.userIds.includes(userId);
        return (
          <button
            key={group.code}
            type="button"
            aria-pressed={mine ? "true" : "false"}
            onClick={() => toggle(group.code)}
            className={cn(
              "inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border border-solid px-2 font-sans text-xs tabular-nums",
              mine
                ? "border-primary/40 bg-primary-soft text-primary-hover"
                : "border-border bg-background text-secondary hover:border-border-strong"
            )}
          >
            <span aria-hidden="true">{emoji.emoji}</span>
            {group.userIds.length}
          </button>
        );
      })}
      <Popover open={open} onOpenChange={setOpen}>
        <Tooltip label={t("Add a reaction")}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={t("Add a reaction")}
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-muted hover:bg-fill hover:text-foreground"
            >
              <SmilePlus className="size-3.5" aria-hidden="true" />
            </button>
          </PopoverTrigger>
        </Tooltip>
        <PopoverContent side="top" className="flex gap-0.5 p-1">
          {emojisList.map((emoji) => (
            <button
              key={emoji.code}
              type="button"
              onClick={() => toggle(emoji.code, true)}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-base hover:bg-fill"
            >
              {emoji.emoji}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default Reactions;
