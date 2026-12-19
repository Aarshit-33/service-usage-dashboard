import { DayComparison } from "./day-comparison";
import { useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Analysis, Metric } from "@/lib/analytics";
import { format, shortDate } from "@/lib/format";

const options = {
  rate: "Error rate",
  requests: "Requests",
  peak: "Peak daily P95",
  cost: "Spend",
  errors: "Errors",
};

function axisLabel(value: number, metric: Metric) {
  if (metric === "rate") return +value.toFixed(3) + "%";
  if (metric === "requests" || metric === "errors") {
    if (value >= 1e6) return +(value / 1e6).toFixed(2) + "M";
    if (value >= 1e3) return +(value / 1e3).toFixed(1) + "k";
  }
  return metric === "cost" ? "$" + value : value + (metric === "peak" ? " ms" : "");
}

export function Trends({ data }: { data: Analysis }) {
  const [metric, setMetric] = useState<Metric>("rate");
  if (data.days.length === 1) return <DayComparison data={data} labels={options} />;
  const chart = data.days.map((d) => ({
    date: d.date,
    previousDate: d.previousDate,
    current: d.current[metric],
    previous: d.previous[metric],
    partial: metric === "cost" ? !d.costComplete : metric === "peak" ? !d.peakComplete : !d.complete,
    previousPartial:
      metric === "cost"
        ? !d.previousCostComplete
        : metric === "peak"
          ? !d.previousPeakComplete
          : !d.previousComplete,
  }));
  const compare = data.hasBaseline && chart.some((p) => p.previous !== null);
  const hasValues = chart.some((p) => p.current !== null);
  const partial = chart.some((p) => p.partial || (compare && p.previousPartial));
  // Keep partial observations distinguishable even without a pointer or tooltip.
  function marker(series: "current" | "previous") {
    return function Point({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) {
      if (index === undefined || cx === undefined || cy === undefined) return null;
      // Recharts can briefly pass indices from the previous date range.
      const item = chart[index];
      if (!item || item[series] === null) return null;
      const incomplete = series === "current" ? item.partial : item.previousPartial;
      const hide = series === "previous" ? chart.length > 1 : chart.length > 14;
      if (hide && !incomplete) return null;
      return (
        <circle
          key={series + index}
          cx={cx}
          cy={cy}
          r={4}
          strokeWidth={2.5}
          fill="var(--background)"
          stroke={
            incomplete ? "var(--warning)" : series === "current" ? "var(--plot)" : "var(--previous)"
          }
        />
      );
    };
  }

  return (
    <section className="panel flex min-w-0 flex-col p-5 lg:p-6" aria-label="Performance trends">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">Performance trends</h2>
        <Select value={metric} onValueChange={(value) => setMetric(value as Metric)}>
          <SelectTrigger className="control gap-5 text-[13px] sm:min-h-9" aria-label="Chart metric">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" position="popper">
            {Object.entries(options).map(([key, name]) => (
              <SelectItem value={key} key={key}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-medium text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="w-5 rounded border-t-[3px] border-plot" />
          Current period
        </span>
        {compare && (
          <span className="flex items-center gap-2">
            <span className="w-5 border-t-2 border-dashed border-[var(--previous)]" />
            Previous period
          </span>
        )}
        {partial && (
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border-2 border-warning" />
            Partial data
          </span>
        )}
      </div>
      <div className="relative mt-5 min-h-52 flex-1">
        {!hasValues ? (
          <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
            No measurements for this period
          </p>
        ) : (
          <div className="absolute inset-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                key={chart.length}
                data={chart}
                margin={{ top: 10, right: 20, bottom: 0, left: 0 }}
                title={options[metric] + " by day"}
              >
                <defs>
                  <linearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--plot)" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="var(--plot)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={12}
                  minTickGap={22}
                  height={32}
                  interval="preserveStartEnd"
                  tickFormatter={(date) => shortDate(date)}
                  tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={metric === "peak" ? 67 : 49}
                  tickMargin={9}
                  tickCount={5}
                  tickFormatter={(v) => axisLabel(v, metric)}
                  tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ stroke: "var(--previous)", strokeDasharray: "4 4" }}
                  isAnimationActive={false}
                  content={({ label, active }) => {
                    const point = chart.find((day) => day.date === label);
                    if (!active || !point) return null;
                    return (
                      <div className="rounded-xl border bg-background px-4 py-3 text-[13px] shadow-lg">
                        <div className="flex justify-between gap-5 text-primary">
                          <span>
                            {shortDate(point.date)}
                            {point.partial && " (partial)"}
                          </span>
                          <strong>{format(point.current, metric)}</strong>
                        </div>
                        {compare && (
                          <div className="mt-1.5 flex justify-between gap-5 text-muted-foreground">
                            <span>
                              {shortDate(point.previousDate)}
                              {point.previousPartial && " (partial)"}
                            </span>
                            <strong>{format(point.previous, metric)}</strong>
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="current"
                  stroke="var(--plot)"
                  strokeWidth={3}
                  fill="url(#trend)"
                  dot={marker("current")}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
                {compare && (
                  <Line
                    type="monotone"
                    dataKey="previous"
                    stroke="var(--previous)"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    dot={marker("previous")}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
