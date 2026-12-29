import React from "react";
import { useNavigate } from "react-router";
import { Responsive } from "react-grid-layout";
import queryString from "query-string";
import { ArrowUpRight, LayoutDashboard, PanelsTopLeft } from "lucide-react";

import api from "../helpers/api";
import modelsUtils from "../helpers/models";
import DataList from "../data/DataList";
import { EmptyState } from "../layout/EmptyState";
import Chart from "./Chart";
import SubGrid from "./SubGrid";
import useElementWidth from "./useElementWidth";
import { WidgetCard, WidgetHeader } from "./Widget";
import { appHref } from "../helpers/runtime";
import { t } from "@/i18n";

// Grid of widgets of a dashboard (targetType "dashboard") or of the overview page of a model ("model_overview").
// Read only: the blocks and their position are declared in the code of the server (`dashboards` option, and
// `overview` of the `modelSettings` option).

const ROW_HEIGHT = 30;
const GAP = 16;
// Under this width the widgets are stacked
const STACK_WIDTH = 640;

const getData = (data, attr) => (data && data[attr] ? data[attr] : "");

// Position of a block in react-grid-layout, never movable
const staticLayout = (block) => ({ x: block.x, y: block.y, w: block.w, h: block.h, static: true });

// Overview page of a record: the value "{record.id}" in the filters of a list is the id of that record
const RECORD_ID = "{record.id}";

const withRecord = (filters, recordId) => {
  if (!filters || recordId === undefined || recordId === null) {
    return filters;
  }
  const replace = (rule) => {
    if (rule && Array.isArray(rule.list)) {
      return { ...rule, list: rule.list.map(replace) };
    }
    return rule && rule.value === RECORD_ID ? { ...rule, value: String(recordId) } : rule;
  };
  return replace(filters);
};

const DatalistWidget = ({ block, recordId }) => {
  const navigate = useNavigate();
  const modelSlug = getData(block.data, "datalist_model");
  const filters = withRecord(getData(block.data, "filters"), recordId);
  // The full list, with the filters of the widget
  const hasFilters = filters && filters.list && filters.list.some((filter) => filter.field || filter.list);
  const listPath = modelSlug
    ? `${modelsUtils.getDataRootPath()}/${modelSlug}/all${
        hasFilters ? `?${queryString.stringify({ filters: JSON.stringify(filters) })}` : ""
      }`
    : null;

  return (
    <WidgetCard flush>
      <WidgetHeader flush title={getData(block.data, "title")} description={getData(block.data, "description")}>
        {listPath && (
          <a
            href={appHref(listPath)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                navigate(listPath);
              }
            }}
            className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary-hover no-underline hover:underline"
          >
            {t("View all")} <ArrowUpRight className="size-3" aria-hidden="true" />
          </a>
        )}
      </WidgetHeader>
      <div className="flex min-h-0 flex-1 flex-col">
        {modelSlug && <DataList modelSlug={modelSlug} baseFilter={filters} isolatedMode={true} />}
      </div>
    </WidgetCard>
  );
};

const ChartWidget = React.memo(function ChartWidget({ block, recordId }) {
  return (
    <WidgetCard>
      <Chart
        blockId={block._id}
        recordId={recordId}
        chart={block.data}
        title={getData(block.data, "title")}
        description={getData(block.data, "description")}
      />
    </WidgetCard>
  );
});

const Grid = (props) => {
  const [widthRef, width] = useElementWidth();
  // blocks: null while loading
  const [blocks, setBlocks] = React.useState(null);

  React.useEffect(() => {
    let cancelled = false;
    setBlocks(null);
    api
      .get(`/app/grid/${props.targetType}/${props.targetId}`)
      .then((data) => {
        if (!cancelled) {
          setBlocks(data.blocks || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBlocks([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [props.targetType, props.targetId]);

  const isOverview = props.targetType === "model_overview";

  if (blocks === null) {
    return (
      <div
        className="grid w-full grid-cols-1 gap-4 self-start p-5 sm:grid-cols-3"
        aria-busy="true"
        aria-label={t("Loading")}
      >
        {[0, 1, 2].map((key) => (
          <div
            key={key}
            className="h-[120px] animate-pulse rounded-lg border border-solid border-border bg-background"
          />
        ))}
      </div>
    );
  }

  // Only parents
  const blocksToShow = blocks.filter((block) => block.parent_id === null);

  if (blocksToShow.length === 0) {
    return (
      <EmptyState
        className="w-full"
        icon={isOverview ? PanelsTopLeft : LayoutDashboard}
        title={isOverview ? t("No overview page") : t("This dashboard is empty")}
        description={
          isOverview
            ? t(
                "The overview of a model (key fields, charts and lists) is declared in the code of your server, in the “modelSettings” option."
              )
            : t(
                "The charts and lists of a dashboard are declared in the code of your server, in the “dashboards” option."
              )
        }
      />
    );
  }

  const renderWidget = (block) => {
    if (block.type === "wrapper") {
      return (
        <WidgetCard>
          <SubGrid
            model={props.model}
            block={block}
            blocks={blocks.filter((child) => child.parent_id === block._id)}
            itemData={props.itemData}
          />
        </WidgetCard>
      );
    } else if (block.type === "chart") {
      return <ChartWidget block={block} recordId={props.recordId} />;
    } else if (block.type === "datalist") {
      return <DatalistWidget block={block} recordId={props.recordId} />;
    }
    return null;
  };

  // Small screens: widgets stacked in the order of the layout (top to bottom, left to right)
  const stackedBlocks = () =>
    [...blocksToShow]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((block) => (
        <div key={block._id} style={{ height: Math.max(block.h * ROW_HEIGHT + (block.h - 1) * GAP, 110) }}>
          {renderWidget(block)}
        </div>
      ));

  return (
    <div className="relative min-h-full w-full flex-1 rounded-lg">
      {/* The width is measured before the grid is shown: rendered at a width of 0 first, the widgets would slide to
          their place */}
      {width === 0 && <div ref={widthRef} className="min-h-full" />}
      {width > 0 && width < STACK_WIDTH && (
        <div ref={widthRef} className="flex flex-col gap-3 p-3">
          {stackedBlocks()}
        </div>
      )}
      {width >= STACK_WIDTH && (
        <Responsive
          innerRef={widthRef}
          className="min-h-full"
          width={width}
          cols={{ lg: 12, md: 12, sm: 12, xs: 12, xxs: 12 }}
          rowHeight={ROW_HEIGHT}
          containerPadding={[20, 20]}
          margin={[GAP, GAP]}
          isDraggable={false}
          isResizable={false}
          isDroppable={false}
        >
          {blocksToShow.map((block) => (
            <div key={block._id} data-grid={staticLayout(block)}>
              {renderWidget(block)}
            </div>
          ))}
        </Responsive>
      )}
    </div>
  );
};

export default Grid;
