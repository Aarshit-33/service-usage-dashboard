import type { Analysis, Metric, Summary } from "./analytics";

export type BreakdownRow = {
  name: string;
  region: string;
  date?: string;
  current: Summary;
  change: number | null;
  missing: string[];
};

export type Sort = { key: "name" | Metric; desc: boolean };

export function breakdown(data: Analysis): BreakdownRow[] {
  if (data.services.length !== 1) {
    return data.services.map((service) => ({ ...service, region: service.regions.join(" ") }));
  }
  const service = data.services[0];
  return data.days.map((day) => {
    const { current, previous } = day;
    const change =
      day.complete && day.previousComplete && current.rate !== null && previous.rate !== null
        ? current.rate - previous.rate
        : null;
    return {
      name: service.name,
      region: service.regions.join(" "),
      date: day.date,
      current,
      change,
      missing: !day.complete
        ? ["Missing day"]
        : [
            ...(!day.costComplete ? ["Missing spend"] : []),
            ...(!day.peakComplete ? ["Missing P95"] : []),
          ],
    };
  });
}

export function sortRows(rows: BreakdownRow[], sort: Sort) {
  const { key, desc } = sort;
  const direction = desc ? -1 : 1;
  return [...rows].sort((a, b) => {
    if (key === "name") return (a.date ?? a.name).localeCompare(b.date ?? b.name) * direction;
    const left = a.current[key],
      right = b.current[key];
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return (left - right) * direction;
  });
}

export function csv(rows: BreakdownRow[], start: string, end: string) {
  const header =
    "From,To,Service,Region,Requests,Errors,Error rate (%),Peak daily P95 (ms),Spend (USD),Coverage";
  const records = rows.map(({ name, region, date, current, missing }) =>
    [
      date ?? start,
      date ?? end,
      name,
      region,
      current.requests,
      current.errors,
      current.rate?.toFixed(4),
      current.peak,
      current.cost?.toFixed(2),
      missing.join(" / ") || "Complete",
    ].join(","),
  );
  return [header, ...records].join("\r\n");
}
