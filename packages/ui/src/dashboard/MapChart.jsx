import { useEffect, useState, useMemo } from "react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { scaleLinear } from "d3-scale";
import maxBy from "lodash/maxBy";

import zones from "../helpers/map-data";
import { t } from "@/i18n";

// Colors from the design tokens (inline styles: the SVG attributes do not read the CSS variables)
const land = { fill: "rgb(var(--am-active))", stroke: "rgb(var(--am-background))", outline: "none" };
const geographyStyle = { default: land, hover: land, pressed: land };
const markerStyle = { fill: "rgb(var(--am-primary))", stroke: "rgb(var(--am-background))" };

const MapChart = ({ chart, data, parentRef }) => {
  const [maxValue, setMaxValue] = useState(0);

  useEffect(() => {
    const max = maxBy(data, "count");
    if (max) {
      setMaxValue(max.count);
    }
  }, []);

  const minPointSize = chart.chart_map_min_point_size || 2;
  const maxPointSize = chart.chart_map_max_point_size || 24;

  const popScale = useMemo(() => scaleLinear().domain([0, maxValue]).range([minPointSize, maxPointSize]), [maxValue]);

  // Check if zone exists
  if (!zones[chart.chart_map_zone]) {
    return t("error");
  }

  const currentZone = zones[chart.chart_map_zone];

  let projectionConfig = {};
  if (currentZone.scale) {
    projectionConfig = {
      scale: currentZone.scale,
      rotate: currentZone.rotate || [0, 0, 0],
      center: currentZone.center,
    };
  }

  let height = "300px";
  if (parentRef.current && parentRef.current.offsetHeight) {
    height = `${parentRef.current.offsetHeight * 0.95}px`;
  }

  return (
    <>
      <ComposableMap
        data-tip=""
        projection={currentZone.projection}
        projectionConfig={projectionConfig}
        // preserveAspectRatio="none"
        style={{ height: height, width: "100%" }}
      >
        <Geographies geography={currentZone.geo_url}>
          {({ geographies }) =>
            geographies.map((geo) => (
              <Geography key={geo.rsmKey} geography={geo} strokeWidth={0.75} style={geographyStyle} />
            ))
          }
        </Geographies>
        {/* <Marker coordinates={[-74.006, 40.7128]}>
        <circle r={8} fill="#F53" />
      </Marker>
      <Marker coordinates={[-0.50476, 44.80203]}>
        <circle r={8} fill="#F53" />
      </Marker> */}
        {data.map(({ coords, count }, key) => {
          // lat lng is natural
          // but lib understand this way => lng lat
          const [lat, lng] = coords;
          return (
            <Marker key={key} coordinates={[lng, lat]}>
              {/* Points without a value (all at 1) stay small: the size only compares values */}
              <circle fillOpacity={0.75} strokeWidth={1} r={maxValue > 1 ? popScale(count) : 4} style={markerStyle} />
            </Marker>
          );
        })}
      </ComposableMap>
    </>
  );
};

export default MapChart;
