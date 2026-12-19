import type { Metric } from "./analytics";

const number = new Intl.NumberFormat("en-US");
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function format(value: number | null, metric: Metric, compact = false) {
  if (value === null) return "—";
  switch (metric) {
    case "cost":
      return dollars.format(value);
    case "peak":
      return number.format(value) + " ms";
    case "rate":
      return value.toFixed(2) + "%";
    default:
      if (compact && value >= 1e6) return (value / 1e6).toFixed(2) + "M";
      return number.format(value);
  }
}

export function shortDate(date: string, year = false) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  });
}

export function serviceTitle(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1).replace(/-api$/, " API").replaceAll("-", " ");
}
