// Maps of the map charts, emitted in the assets of the build (the server only serves index.html and /assets)
import countries110m from "../maps/countries-110m.json?url";
import countries50m from "../maps/countries-50m.json?url";

// Map backgrounds: the countries of Natural Earth (world-atlas 2.0.2, served by the app from static/maps), lighter
// for the world and the continents, more detailed for the zones of a country
const data = {
  world: {
    geo_url: countries110m,
    scale: 248,
    center: [13, 8],
    projection: "geoEqualEarth",
    value: "world",
    label: "World",
  },
  "continent-africa": {
    geo_url: countries110m,
    scale: 468,
    center: [20, 2],
    projection: "geoAzimuthalEqualArea",
    value: "continent-africa",
    label: "Africa (Continent)",
  },
  "continent-asia": {
    geo_url: countries110m,
    scale: 362,
    center: [4, 44],
    projection: "geoAlbers",
    value: "continent-asia",
    rotate: [-92, 0, 0],
    label: "Asia (Continent)",
  },
  "continent-europe": {
    geo_url: countries110m,
    scale: 790,
    center: [16, 58],
    projection: "geoAlbers",
    value: "continent-europe",
    rotate: [-7, 0, 0],
    label: "Europe (Continent)",
  },
  "continent-north-america": {
    geo_url: countries110m,
    scale: 420,
    center: [22, 50],
    projection: "geoAlbers",
    value: "continent-north-america",
    rotate: [110, 0, 0],
    label: "North America (Continent)",
  },
  "continent-oceania": {
    geo_url: countries110m,
    scale: 730,
    center: [5, -24],
    projection: "geoAzimuthalEqualArea",
    value: "continent-oceania",
    rotate: [225, 0, 0],
    label: "Oceania (Continent)",
  },
  "continent-south-america": {
    geo_url: countries110m,
    scale: 495,
    center: [-4, -20],
    projection: "geoAzimuthalEqualArea",
    value: "continent-south-america",
    rotate: [53, 0, 0],
    label: "South America (Continent)",
  },
  "country-algeria": {
    geo_url: countries50m,
    scale: 1922,
    center: [2.4, 28],
    projection: "geoAzimuthalEqualArea",
    value: "country-algeria",
    label: "Algeria (Country)",
  },
  "country-argentina": {
    geo_url: countries50m,
    scale: 1000,
    center: [-5.6, -38],
    rotate: [58, 0, 0],
    projection: "geoAzimuthalEqualArea",
    value: "country-argentina",
    label: "Argentina (Country)",
  },
  "country-belgium": {
    geo_url: countries50m,
    scale: 18000,
    center: [4.5, 50.5],
    rotate: [0, 0, 0],
    projection: "geoAzimuthalEqualArea",
    value: "country-belgium",
    label: "Belgium (Country)",
  },
  "country-chile": {
    geo_url: countries50m,
    scale: 890,
    center: [-34, -36],
    rotate: [30, 0, 0],
    projection: "geoAzimuthalEqualArea",
    value: "country-chile",
    label: "Chile (Country)",
  },
  "country-france": {
    geo_url: countries50m,
    scale: 3752,
    center: [3, 46.3],
    projection: "geoAzimuthalEqualArea",
    value: "country-france",
    label: "France (Country)",
  },
  "country-usa": {
    geo_url: countries50m,
    scale: 1220,
    center: [2, 38],
    rotate: [100, 0, 0],
    projection: "geoAlbers", // geoAlbersUsa crashed the whole map if some market are outside the map bounds
    value: "country-usa",
    label: "United States (Country)",
  },
};

export default data;
