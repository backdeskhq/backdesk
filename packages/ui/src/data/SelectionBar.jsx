import { ChevronDown, Download, Loader2, Trash2, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@/ui";
import { t } from "@/i18n";

const barButton =
  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[5px] border-0 bg-transparent px-2.5 font-sans text-sm text-[#E4E4EA] hover:bg-white/10 disabled:cursor-default disabled:opacity-50 [&_svg]:size-3.5";

// Floating bar shown when rows are selected: export, actions, delete
// actions: [{ code, label, action }] (export_csv and delete get their own buttons)
const SelectionBar = ({ count, itemName, actions = [], loading, onClear }) => {
  if (!count) {
    return null;
  }
  const exportAction = actions.find((a) => a.code === "export_csv");
  const deleteAction = actions.find((a) => a.code === "delete");
  const otherActions = actions.filter((a) => a.code !== "export_csv" && a.code !== "delete" && a.type !== "separator");

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-14 z-30 flex justify-center px-4">
      <div
        role="toolbar"
        aria-label={t("Selected items")}
        className="pointer-events-auto flex h-10 animate-pop-in items-center gap-1 rounded-lg bg-inverse py-0 ps-3.5 pe-1.5 text-inverse-foreground shadow-bar"
      >
        <span className="pe-2 font-medium">{t("{count} {name} selected", { count, name: itemName })}</span>
        <span aria-hidden="true" className="h-5 w-px bg-white/15" />
        {loading && (
          <Loader2 className="mx-2 size-4 animate-spin text-[#B4B4BE]" aria-label={t("Loading the actions")} />
        )}
        {exportAction && (
          <button type="button" className={barButton} onClick={exportAction.action} disabled={loading}>
            <Download /> {t("Export CSV")}
          </button>
        )}
        {otherActions.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className={barButton} disabled={loading}>
                {t("Actions")} <ChevronDown />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="center" sideOffset={8}>
              {otherActions.map((action) => (
                <DropdownMenuItem key={action.code} onSelect={action.action}>
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {deleteAction && (
          <button
            type="button"
            className={cn(barButton, "text-[#FF9B9B]")}
            onClick={deleteAction.action}
            disabled={loading}
          >
            <Trash2 /> {t("Delete")}
          </button>
        )}
        <button
          type="button"
          aria-label={t("Clear the selection")}
          className={cn(barButton, "px-1.5 text-[#B4B4BE]")}
          onClick={onClear}
        >
          <X />
        </button>
      </div>
    </div>
  );
};

export default SelectionBar;
