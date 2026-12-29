import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, NativeSelect, cn } from "@/ui";
import modelsUtils from "../helpers/models";
import utils from "../helpers/utils";
import { t, tx } from "@/i18n";

// Pagination bar under a data list. Compact (dashboard widget): the range and the arrows only
const ListFooter = ({
  modelSlug,
  totalItem,
  pagination,
  loading,
  goToPage,
  setRowsPerPage,
  embedded = false,
  compact = false,
}) => {
  if (!pagination || !pagination.current || !pagination.count) {
    return null;
  }

  const currentPage = pagination.current;
  const pageCount = pagination.count;
  const rowsPerPage = pagination.rows_per_page || modelsUtils.DEFAULT_ROWS_PER_PAGE;
  const rangeMin = (currentPage - 1) * rowsPerPage + 1;
  const rangeMax = Math.min(currentPage * rowsPerPage, totalItem);
  const name = modelsUtils.getName(modelSlug, totalItem <= 1 ? "singular" : "plural");

  return (
    <div
      className={cn(
        "flex h-10 shrink-0 flex-wrap items-center gap-3 border-0 border-t border-solid border-border bg-background px-5 text-xs text-muted",
        // Embedded in a card (relations of an item, dashboard widget): no background of its own
        embedded && "bg-transparent"
      )}
    >
      <span className={cn("tabular-nums", loading && "opacity-50")}>
        {tx("{from}–{to} of {total} {name}", {
          from: utils.formatNumber(rangeMin),
          to: utils.formatNumber(rangeMax),
          total: utils.formatNumber(totalItem),
          name: <span className="max-sm:hidden">{name}</span>,
        })}
      </span>
      <div className="flex-1" />
      {!compact && (
        <label className="flex items-center gap-1.5 max-sm:hidden">
          {t("Rows")}
          <NativeSelect
            value={rowsPerPage}
            disabled={loading}
            onChange={(e) => setRowsPerPage(parseInt(e.target.value))}
          >
            {modelsUtils.ROWS_PER_PAGE_OPTIONS.map((rows) => (
              <option key={rows} value={rows}>
                {rows}
              </option>
            ))}
          </NativeSelect>
        </label>
      )}
      {!compact && (
        <label className="flex items-center gap-1.5 tabular-nums">
          {tx("Page {page} of {count}", {
            page:
              pageCount <= 500 ? (
                <NativeSelect
                  value={currentPage}
                  disabled={loading}
                  onChange={(e) => goToPage(parseInt(e.target.value))}
                >
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => (
                    <option key={page} value={page}>
                      {page}
                    </option>
                  ))}
                </NativeSelect>
              ) : (
                <span className="text-foreground">{utils.formatNumber(currentPage)}</span>
              ),
            count: utils.formatNumber(pageCount),
          })}
        </label>
      )}
      <span className="flex gap-0.5">
        <Button
          size="icon-sm"
          aria-label={t("Previous page")}
          disabled={loading || currentPage <= 1}
          onClick={() => goToPage(currentPage - 1)}
        >
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
        <Button
          size="icon-sm"
          aria-label={t("Next page")}
          disabled={loading || currentPage >= pageCount}
          onClick={() => goToPage(currentPage + 1)}
        >
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      </span>
    </div>
  );
};

export default ListFooter;
