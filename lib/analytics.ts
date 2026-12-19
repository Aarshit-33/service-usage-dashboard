import type { UsageRow } from "./normalize";

export const trendThreshold = 0.5;

export type DateRange = { start: string; end: string };
export type Metric = "requests" | "errors" | "rate" | "cost" | "peak";
export type Summary = Record<Metric, number | null>;
export type Analysis = ReturnType<typeof analyze>;
export type Service = Analysis["services"][number];

export function shift(date: string, days: number) {
  const value = new Date(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function summarize(rows: UsageRow[]): Summary {
  if (!rows.length) return { requests: null, errors: null, rate: null, cost: null, peak: null };
  let requests = 0,
    errors = 0;
  let cents: number | null = null;
  let peak: number | null = null;

  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    if (row.cost_usd !== null) cents = (cents ?? 0) + Math.round(row.cost_usd * 100);
    // Daily percentiles cannot be combined into a percentile for the whole period.
    if (row.p95_ms !== null) peak = Math.max(peak ?? 0, row.p95_ms);
  }

  return {
    requests,
    errors,
    rate: requests ? (errors / requests) * 100 : null,
    cost: cents === null ? null : cents / 100,
    peak,
  };
}

function inRange(rows: UsageRow[], range: DateRange) {
  return rows.filter((row) => row.date >= range.start && row.date <= range.end);
}

export function analyze(rows: UsageRow[], range: DateRange, service = "") {
  const selected = rows.filter((row) => !service || row.service === service);
  const names = [...new Set(selected.map((row) => row.service))].sort();
  const length = 1 + (Date.parse(range.end) - Date.parse(range.start)) / 86400000;
  const prior = { start: shift(range.start, -length), end: shift(range.start, -1) };
  const currentRows = inRange(selected, range);
  const previousRows = inRange(selected, prior);
  const dayRows = (date: string) => selected.filter((row) => row.date === date);
  const expected = new Set(selected.map((row) => JSON.stringify([row.service, row.region]))).size;

  const days = Array.from({ length }, (_, i) => {
    const date = shift(range.start, i);
    const previousDate = shift(prior.start, i);
    const today = dayRows(date);
    const before = dayRows(previousDate);
    return {
      date,
      previousDate,
      current: summarize(today),
      previous: summarize(before),
      complete: today.length === expected,
      peakComplete: today.length === expected && today.every((r) => r.p95_ms !== null),
      previousPeakComplete: before.length === expected && before.every((r) => r.p95_ms !== null),
      previousComplete: before.length === expected,
      costComplete: today.length === expected && today.every((row) => row.cost_usd !== null),
      previousCostComplete: before.length === expected && before.every((row) => row.cost_usd !== null),
    };
  });

  const services = names.map((name) => {
    const group = selected.filter((row) => row.service === name);
    const observations = inRange(group, range);
    const baseline = inRange(group, prior);
    const current = summarize(observations);
    const previous = summarize(baseline);
    const regions = [...new Set(group.map((row) => row.region))];
    const complete = (period: UsageRow[]) =>
      period.length === regions.length * length && period.every((row) => row.requests > 0);

    const change =
      current.rate !== null && previous.rate !== null && complete(observations) && complete(baseline)
        ? current.rate - previous.rate
        : null;
    const missing: string[] = [];
    if (observations.length < regions.length * length) missing.push("Missing day");
    if (observations.some((r) => r.cost_usd === null)) missing.push("Missing spend");
    if (observations.some((r) => r.p95_ms === null)) missing.push("Missing P95");
    return { name, regions, current, previous, change, missing };
  });

  // Compare percentage points, avoiding large relative swings from tiny baselines.
  const alert = services
    .filter((s) => s.change !== null && s.change >= trendThreshold)
    .sort((a, b) => Number(b.change) - Number(a.change))[0];

  return {
    current: summarize(currentRows),
    previous: summarize(previousRows),
    days,
    services,
    alert,
    hasBaseline: rows.some((row) => row.date <= prior.start),
    partial: days.some((day) => !day.complete),
    partialCost: days.some((day) => !day.costComplete),
  };
}

// A missing high-volume service can make normal traffic look like growth.
// Only compare complete pairs, while keeping headline totals as reported.
export function comparison(data: Analysis, metric: "requests" | "rate" | "cost") {
  if (!data.hasBaseline) return null;
  const pairs = data.days.filter((d) =>
    metric === "cost" ? d.costComplete && d.previousCostComplete : d.complete && d.previousComplete,
  );
  if (!pairs.length) return null;

  const value = (side: "current" | "previous") => {
    const sum = (key: Metric) => pairs.reduce((total, pair) => total + (pair[side][key] ?? 0), 0);
    if (metric !== "rate") return sum(metric);
    return sum("requests") ? (sum("errors") / sum("requests")) * 100 : null;
  };
  const before = value("previous"),
    now = value("current");
  if (before === null || now === null || (before === 0 && metric !== "rate")) return null;
  return {
    change: metric === "rate" ? now - before : (now / before - 1) * 100,
    count: pairs.length,
    before,
    now,
  };
}
