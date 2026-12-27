// Query string of the requests, built like axios 0.x did: the format the API and its data connectors read.
// Arrays as key[]=value, objects (filters, segment, composite ids) as JSON. axios 1.x would send the objects as
// key[a][b]=value instead

const encode = (value) =>
  encodeURIComponent(value)
    .replace(/%40/gi, "@")
    .replace(/%3A/gi, ":")
    .replace(/%24/g, "$")
    .replace(/%2C/gi, ",")
    .replace(/%20/g, "+")
    .replace(/%5B/gi, "[")
    .replace(/%5D/gi, "]");

export const serializeParams = (params) => {
  const parts = [];
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === null || value === undefined) {
      return;
    }
    const name = Array.isArray(value) ? `${key}[]` : key;
    (Array.isArray(value) ? value : [value]).forEach((item) => {
      let text = item;
      if (item instanceof Date) {
        text = item.toISOString();
      } else if (item !== null && typeof item === "object") {
        text = JSON.stringify(item);
      }
      parts.push(`${encode(name)}=${encode(text)}`);
    });
  });
  return parts.join("&");
};
