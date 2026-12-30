import React from "react";
import { useNavigate } from "react-router";
import { AlertTriangle } from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend,
  Filler,
} from "chart.js";
import { Doughnut, Bar, Line } from "react-chartjs-2";
import { SegmentButton, cn, tokenColor, useTheme } from "@/ui";

import api from "../helpers/api";
import { getLocale, t, tn, msg } from "../i18n";
import modelsUtils from "../helpers/models";
import utils from "../helpers/utils";
import currencies from "../helpers/currencies";
import MapChart from "./MapChart";
import { WidgetHeader } from "./Widget";
import { appHref } from "../helpers/runtime";

// Chart widget of the dashboards and of the overview pages: fetches its data from the server and draws it

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  ArcElement,
  ChartTooltip,
  Legend,
  Filler
);

// Chart.js draws on a canvas: the design tokens are read as plain colors at each render (they change with the theme).
// The series colors stay the same in both themes
const getColors = () => ({
  background: tokenColor("background"),
  secondary: tokenColor("secondary"),
  muted: tokenColor("muted"),
  grid: tokenColor("fill"),
  tooltip: tokenColor("inverse"),
  tooltipText: tokenColor("inverse-foreground"),
});
const seriesColors = ["#3D63DD", "#9DB1EE", "#2E9D5B", "#E08A2E", "#7C3AED"];
const pieColors = [
  "#3D63DD",
  "#6F8DE6",
  "#9DB1EE",
  "#C9D5F6",
  "#2E9D5B",
  "#7BC496",
  "#E08A2E",
  "#F2BE85",
  "#7C3AED",
  "#B4B4BE",
];

ChartJS.defaults.font.family = '"Inter Variable", Inter, system-ui, sans-serif';
ChartJS.defaults.font.size = 11;
Object.assign(ChartJS.defaults.plugins.tooltip, {
  padding: 8,
  cornerRadius: 6,
  boxPadding: 4,
  usePointStyle: true,
  titleFont: { weight: "500" },
});

const timeframeOptions = [
  { code: "day", label: msg("Day") },
  { code: "week", label: msg("Week") },
  { code: "month", label: msg("Month") },
  { code: "year", label: msg("Year") },
];

const hexToRgba = (hex, alpha) => {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
};

// Settings of a field shown as a currency (Model settings › Fields), null for the other fields
// Currency of the values of a chart: `currency` (and `cents`) of the block declared on the server
const getChartCurrencyField = (chart) => chart.chart_currency || null;

const compactNumber = (value) =>
  new Intl.NumberFormat(getLocale(), { notation: "compact", maximumFractionDigits: 1 }).format(value);

// A value of the chart: with its currency when the field is shown as one (amounts from 1,000 rounded to the unit),
// compact for the axes ("40K $")
const formatAmount = (value, currencyField, compact = false) => {
  if (!currencyField) {
    return utils.displayNumber(value);
  }
  const amount = currencyField.amounts_in_cents ? Number(value) / 100 : Number(value);
  const currency = currencies[currencyField.currency_code];
  let number = utils.displayAmount(amount);
  if (compact) {
    number = compactNumber(amount);
  } else if (Math.abs(amount) >= 1000) {
    number = utils.formatNumber(amount, 0);
  }
  return `${number} ${currency ? currency.symbol : "$"}`;
};

const Centered = ({ children, className }) => (
  <div className={cn("flex h-full min-h-[60px] flex-col items-center justify-center gap-2 text-center", className)}>
    {children}
  </div>
);

// Placeholder of a widget while its data loads, shaped like the chart to come
const barHeights = [45, 70, 55, 85, 40, 65, 90, 60, 75, 50, 80, 68];
const rankingWidths = [92, 78, 64, 52, 40];
const ChartSkeleton = ({ type }) => {
  if (type === "pie") {
    return (
      <Centered className="animate-pulse">
        <div className="aspect-square h-[70%] max-h-[180px] min-h-[60px] rounded-full border-[18px] border-solid border-fill" />
      </Centered>
    );
  }
  if (type === "ranking") {
    return (
      <div className="flex h-full min-h-[60px] animate-pulse flex-col justify-center gap-3" aria-hidden="true">
        {rankingWidths.map((width) => (
          <div key={width} className="flex items-center gap-3">
            <div className="h-2.5 rounded-sm bg-fill" style={{ width: `${width * 0.55}%` }} />
            <div className="ms-auto h-2.5 w-10 rounded-sm bg-fill" />
          </div>
        ))}
      </div>
    );
  }
  if (type === "bar" || type === "line") {
    return (
      <div
        className="flex h-full min-h-[60px] animate-pulse items-end gap-[3%] border-0 border-b border-solid border-fill"
        aria-hidden="true"
      >
        {barHeights.map((height, key) => (
          <div key={key} className="flex-1 rounded-t-sm bg-fill" style={{ height: `${height}%` }} />
        ))}
      </div>
    );
  }
  return <div className="h-full min-h-[60px] animate-pulse rounded bg-fill" aria-hidden="true" />;
};

const Chart = (props) => {
  const navigate = useNavigate();
  useTheme(); // drawn again with the colors of the new theme
  const colors = getColors();
  const tooltipColors = {
    backgroundColor: colors.tooltip,
    titleColor: colors.tooltipText,
    bodyColor: colors.tooltipText,
  };
  const [state, setState] = React.useState({
    loading: true,
    chart: {
      data: null,
      config: null,
    },
    selectedTimeframe: props.chart.chart_timeframe || "",
  });
  const chartContainerRef = React.useRef(null);


  // The numbers come from the `query` function of the block, run on the server.
  // timeframe: the period chosen in the selector of a line or bar chart
  // silent: a refresh of a live chart, which keeps what is displayed until the new numbers arrive
  const getData = (timeframe = props.chart.chart_timeframe, silent = false) => {
    const body = {};
    if (timeframe) {
      body.timeframe = timeframe;
    }
    // Overview page of a record: the query receives the record that is displayed
    if (props.recordId !== undefined && props.recordId !== null) {
      body.record_id = String(props.recordId);
    }
    if (!silent) {
      setState((prev) => ({ ...prev, loading: true }));
    }

    api
      .post(`/app/blocks/${props.blockId}/query`, body)
      .then(({ chart }) => {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: chart ? null : t("Invalid response"),
          chart: chart || prev.chart,
        }));
      })
      .catch((e) => {
        // A refresh that fails keeps the last numbers: the next one may work
        if (silent) {
          return;
        }
        setState((prev) => ({
          ...prev,
          loading: false,
          error: utils.getErrorMessage(e, t("Unable to load this chart")),
        }));
      });
  };

  // Live chart (`refresh: <seconds>` on the block): the query runs again at that pace, only while
  // the page is visible, and at once when the user comes back to it
  const refreshSeconds = Number(props.chart.chart_refresh) || 0;
  // What a refresh runs: always the current block, record and period
  const refreshRef = React.useRef(null);
  React.useEffect(() => {
    refreshRef.current = () => getData(state.selectedTimeframe || props.chart.chart_timeframe, true);
  });

  React.useEffect(() => {
    if (refreshSeconds <= 0) {
      return undefined;
    }
    const refresh = () => {
      if (document.visibilityState === "visible" && refreshRef.current) {
        refreshRef.current();
      }
    };
    const timer = setInterval(refresh, refreshSeconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refreshSeconds]);

  React.useEffect(() => {
    getData(state.selectedTimeframe || props.chart.chart_timeframe);
  }, [props.blockId, props.recordId]);

  const applyTimeframe = (timeframe) => {
    setState((prev) => ({
      ...prev,
      selectedTimeframe: timeframe,
    }));
    getData(timeframe);
  };

  const showTimeframeSelector = () => {
    return ["bar", "line"].includes(props.chart.chart_type) && props.chart.chart_show_timeframe_selector === true;
  };

  // Ticks and tooltip titles of the time series: the keys returned by the query, as they are
  const formatDateLabel = (label) => label;

  const isValidSeries = () =>
    state.chart.config &&
    state.chart.data &&
    state.chart.config.xaxis &&
    state.chart.config.xaxis.length > 0 &&
    state.chart.config.yaxis &&
    state.chart.config.yaxis.length > 0;

  const getSeriesData = (type) => {
    const xAxisKey = state.chart.config.xaxis[0].dataKey;
    const datasets = state.chart.config.yaxis.map((yAxis, key) => {
      const color = seriesColors[key % seriesColors.length];
      const dataset = {
        label: yAxis.name,
        yAxisID: `Y${key + 1}`,
        data: state.chart.data.map((data) => data[yAxis.dataKey] || 0),
        backgroundColor: color,
        borderColor: color,
      };
      if (type === "line") {
        Object.assign(dataset, {
          borderWidth: 2,
          cubicInterpolationMode: "monotone",
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBorderWidth: 2,
          pointHoverBorderColor: colors.background,
          fill: key === 0 ? "origin" : false,
          backgroundColor: hexToRgba(color, 0.07),
        });
      } else {
        Object.assign(dataset, { borderRadius: 4, maxBarThickness: 28 });
      }
      return dataset;
    });

    return {
      labels: state.chart.data.map((d) => d[xAxisKey]),
      datasets,
    };
  };

  const getSeriesOptions = () => {
    const currencyField = getChartCurrencyField(props.chart);
    const yScales = {};
    state.chart.config.yaxis.forEach((yAxis, key) => {
      yScales[`Y${key + 1}`] = {
        beginAtZero: true, // counts and sums read wrongly when the axis starts at the lowest value
        display: yAxis.visible !== false,
        position: yAxis.orientation === "right" ? "right" : "left",
        grid: { color: colors.grid, drawTicks: false },
        border: { display: false },
        ticks: {
          color: colors.muted,
          padding: 8,
          maxTicksLimit: 5,
          ...(currencyField ? { callback: (value) => formatAmount(value, currencyField, true) } : {}),
        },
      };
    });

    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: state.chart.config.yaxis.length > 1,
          position: "bottom",
          labels: { usePointStyle: true, boxWidth: 6, boxHeight: 6, color: colors.secondary },
        },
        tooltip: {
          ...tooltipColors,
          callbacks: {
            title: (context) => formatDateLabel(context[0].label, true),
            ...(currencyField
              ? { label: (context) => `${context.dataset.label}: ${formatAmount(context.parsed.y, currencyField)}` }
              : {}),
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: colors.muted,
            maxRotation: 0,
            autoSkipPadding: 12,
            callback(value) {
              return formatDateLabel(this.getLabelForValue(value));
            },
          },
        },
        ...yScales,
      },
    };
  };

  const showSeries = (type) => {
    if (!isValidSeries()) {
      return <ErrorMessage message={t("Invalid data format")} />;
    }
    const ChartType = type === "line" ? Line : Bar;
    return (
      <div className="relative h-full min-h-0">
        <ChartType data={getSeriesData(type)} options={getSeriesOptions()} />
      </div>
    );
  };

  const showPie = () => {
    const data = {
      labels: state.chart.data.map((d) => d.key),
      datasets: [
        {
          data: state.chart.data.map((d) => d.value),
          backgroundColor: state.chart.data.map((d, key) => pieColors[key % pieColors.length]),
          borderColor: colors.background,
          borderWidth: 2,
          hoverOffset: 4,
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: {
          position: "right",
          labels: { usePointStyle: true, boxWidth: 6, boxHeight: 6, padding: 10, color: colors.secondary },
        },
        tooltip: tooltipColors,
      },
    };

    return (
      <div className="relative h-full min-h-0">
        <Doughnut data={data} options={options} />
      </div>
    );
  };

  const showNumber = () => (
    <div className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground">
      {formatAmount(state.chart.data, getChartCurrencyField(props.chart))}
    </div>
  );

  // The objective is in the unit of the field (cents for amounts in cents), like the computed value
  const showObjective = () => {
    const objective = Number(props.chart.chart_objective) || 0;
    const percent = objective ? (state.chart.data * 100) / objective : 0;
    const currencyField = getChartCurrencyField(props.chart);
    return (
      <div>
        {/* In a narrow card, the objective goes under the value instead of running out of the card */}
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="whitespace-nowrap text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground">
            {formatAmount(state.chart.data, currencyField)}
          </span>
          <span className="whitespace-nowrap text-sm tabular-nums text-muted">
            / {formatAmount(objective, currencyField)}
          </span>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-fill"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(Math.min(percent, 100))}
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(percent, 100)}%` }} />
        </div>
        <div className="mt-1.5 text-xs tabular-nums text-muted">
          {t("{percent}% of the objective", { percent: Math.round(percent) })}
        </div>
      </div>
    );
  };

  const goToItem = (e, ranking) => {
    if (e.metaKey || e.ctrlKey) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    navigate(modelsUtils.getModelItemPath(ranking.item_model, ranking.item_id));
  };

  const showRanking = () => (
    <ol className="m-0 list-none p-0">
      {state.chart.data.map((ranking, key) => (
        <li
          key={key}
          className="flex h-8 items-center gap-2 border-0 border-b border-solid border-fill text-sm last:border-b-0"
        >
          <span className="w-5 shrink-0 text-xs tabular-nums text-muted">{key + 1}</span>
          {/* A row links to a record when the query gives its `model` and `id` */}
          {ranking.item_model && ranking.item_id ? (
            <a
              href={appHref(modelsUtils.getModelItemPath(ranking.item_model, ranking.item_id))}
              onClick={(e) => goToItem(e, ranking)}
              className="min-w-0 flex-1 truncate font-medium text-foreground no-underline hover:text-primary-hover hover:underline"
            >
              {ranking.key}
            </a>
          ) : (
            <span className="min-w-0 flex-1 truncate font-medium text-foreground">{ranking.key}</span>
          )}
          <span className="shrink-0 font-medium tabular-nums text-foreground">
            {formatAmount(ranking.value, getChartCurrencyField(props.chart))}
          </span>
        </li>
      ))}
    </ol>
  );

  const showMap = () => (
    <div className="h-full min-h-0">
      <MapChart chart={props.chart} data={state.chart.data} parentRef={chartContainerRef} />
    </div>
  );

  const ErrorMessage = ({ message }) => {
    return (
      <Centered>
        <AlertTriangle className="size-4 text-danger-text" aria-hidden="true" />
        <div className="max-w-[320px] text-xs text-danger-text">{message}</div>
      </Centered>
    );
  };

  const showChartElement = () => {
    const type = props.chart.chart_type;
    if (state.loading) {
      return ["single_value", "objective"].includes(type) ? (
        <div className="h-7 w-24 animate-pulse rounded bg-fill" />
      ) : (
        <ChartSkeleton type={type} />
      );
    } else if (state.error) {
      return <ErrorMessage message={state.error} />;
    } else if (
      !state.chart ||
      state.chart.data === null ||
      typeof state.chart.data === "undefined" ||
      state.chart.data.length === 0
    ) {
      return (
        <Centered>
          <div className="text-xs text-muted">{t("No data to show")}</div>
        </Centered>
      );
    } else if (type === "pie") {
      return showPie();
    } else if (type === "single_value") {
      return showNumber();
    } else if (type === "objective") {
      return showObjective();
    } else if (type === "bar" || type === "line") {
      return showSeries(type);
    } else if (type === "ranking") {
      return showRanking();
    } else if (type === "map_point") {
      return showMap();
    }
    return null;
  };

  const isKpi = ["single_value", "objective"].includes(props.chart.chart_type);

  return (
    <>
      <WidgetHeader title={props.title} description={props.description} kpi={isKpi}>
        {refreshSeconds > 0 && (
          <span
            className="flex shrink-0 items-center gap-1 text-2xs font-medium uppercase tracking-wide text-muted"
            title={tn("Updated every {count} second", "Updated every {count} seconds", refreshSeconds)}
          >
            <span className="size-1.5 animate-pulse rounded-full bg-success" aria-hidden="true" />
            {t("Live")}
          </span>
        )}
        {showTimeframeSelector() && (
          <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label={t("Timeframe")}>
            {timeframeOptions.map((timeframe) => (
              <SegmentButton
                key={timeframe.code}
                active={state.selectedTimeframe === timeframe.code}
                onClick={() => applyTimeframe(timeframe.code)}
                onMouseDown={(e) => e.stopPropagation()}
                className="h-[22px] px-2 text-xs"
              >
                {t(timeframe.label)}
              </SegmentButton>
            ))}
          </div>
        )}
      </WidgetHeader>
      <div
        ref={chartContainerRef}
        className={cn(
          "relative min-h-0 flex-1",
          isKpi ? "pt-2" : "pt-3",
          props.chart.chart_type === "ranking" && "overflow-auto"
        )}
      >
        {showChartElement()}
      </div>
    </>
  );
};

export default Chart;
