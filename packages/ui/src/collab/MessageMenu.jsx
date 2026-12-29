import { MoreHorizontal, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn, useToast } from "@/ui";

import confirmDialog from "../helpers/confirm";
import utils from "../helpers/utils";
import { t } from "@/i18n";

// Is the user the author of a conversation or of a comment (user: populated user or id)
export const isAuthor = (user, currentUser) =>
  !!user && !!currentUser && String(user._id || user) === String(currentUser._id);

// "…" menu of a conversation or of a comment written by the current user (shown on hover of the parent "group")
// onDelete returns a promise
const MessageMenu = ({ kind = "comment", onDelete, className }) => {
  const toast = useToast();

  const remove = async () => {
    const isConversation = kind === "conversation";
    const confirmed = await confirmDialog({
      title: isConversation ? t("Delete the conversation") : t("Delete the comment"),
      message: isConversation
        ? t("The conversation and all its replies will be deleted for everyone. This cannot be undone.")
        : t("The comment will be deleted for everyone. This cannot be undone."),
      confirmLabel: t("Delete"),
      isDanger: true,
    });
    if (!confirmed) {
      return;
    }
    onDelete().catch((e) =>
      toast({
        position: "top",
        description: utils.getErrorMessage(e),
        status: "error",
        duration: 8000,
        isClosable: true,
      })
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={kind === "conversation" ? t("Conversation options") : t("Comment options")}
          className={cn(
            "inline-flex size-6 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-muted opacity-0 hover:bg-fill hover:text-foreground focus-visible:opacity-100 data-[state=open]:bg-fill data-[state=open]:opacity-100 group-hover/activity:opacity-100 group-hover/comment:opacity-100 [@media(hover:none)]:opacity-100",
            className
          )}
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[180px]">
        <DropdownMenuItem tone="danger" onSelect={remove}>
          <Trash2 aria-hidden="true" />
          {kind === "conversation" ? t("Delete the conversation") : t("Delete the comment")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default MessageMenu;
