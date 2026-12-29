import { Download, ListFilter, Loader2, Search, X } from "lucide-react";
import { Button, CountBadge, InputWithIcon, SegmentButton, Tooltip, cn } from "@/ui";
import { t } from "@/i18n";

// Bar above a data list: segments on the left, search and filters on the right
// segments: [{ code, label, active, onSelect }] (optional)
const ListToolbar = ({
  segments = [],
  search,
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
  searchPlaceholder,
  filtersCount = 0,
  onOpenFilters,
  // Exports the whole list as it is searched and filtered (optional)
  onExport,
  exporting = false,
  embedded = false,
}) => (
  <div
    className={cn(
      "flex min-h-11 shrink-0 flex-wrap items-center gap-1.5 border-0 border-b border-solid border-border bg-background px-5 py-2",
      // Embedded in a card (relations of an item, dashboard widget): no background of its own
      embedded && "bg-transparent"
    )}
  >
    {segments.map((segment) => (
      <SegmentButton key={segment.code} active={segment.active} onClick={segment.onSelect}>
        {segment.label}
      </SegmentButton>
    ))}
    <div className="flex-1" />
    <form onSubmit={onSearchSubmit} className="w-[260px] max-sm:w-full" role="search">
      <InputWithIcon
        icon={Search}
        type="search"
        name="search"
        value={search}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        autoComplete="off"
        className="pe-1"
        inputClassName="[&::-webkit-search-cancel-button]:hidden"
      />
    </form>
    {onSearchClear && search && (
      <Button variant="ghost" size="icon" aria-label={t("Clear the search")} onClick={onSearchClear}>
        <X />
      </Button>
    )}
    <Button onClick={onOpenFilters} className={cn(filtersCount > 0 && "border-primary/40 text-primary-hover")}>
      <ListFilter /> {t("Filter")}
      {filtersCount > 0 && <CountBadge>{filtersCount}</CountBadge>}
    </Button>
    {onExport && (
      <Tooltip label={t("Export CSV")}>
        <Button size="icon" aria-label={t("Export CSV")} onClick={onExport} disabled={exporting}>
          {exporting ? <Loader2 className="animate-spin" /> : <Download />}
        </Button>
      </Tooltip>
    )}
  </div>
);

export default ListToolbar;
