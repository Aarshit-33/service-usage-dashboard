import { Activity, ArrowDownRight, ArrowUpRight, CircleAlert, Info, Wallet } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { comparison, type Analysis } from "@/lib/analytics";
import { format } from "@/lib/format";
import { cn } from "@/lib/utils";

const metrics = [
  {
    key: "requests",
    name: "Total requests",
    icon: Activity,
    color: "var(--plot)",
    style: "bg-plot/10 text-primary",
    help: "Sum of recorded requests.",
  },
  {
    key: "rate",
    name: "Error rate",
    icon: CircleAlert,
    color: "var(--rose)",
    style: "bg-rose/10 text-destructive",
    help: "Errors divided by total requests. Changes are in percentage points (pp).",
  },
  {
    key: "cost",
    name: "Total spend",
    icon: Wallet,
    color: "var(--teal)",
    style: "bg-teal/10 text-positive",
    help: "Sum of valid daily costs in USD. Negative or missing costs are excluded.",
  },
] as const;

type Key = (typeof metrics)[number]["key"];

function Sparkline({ data, metric, color }: { data: Analysis; metric: Key; color: string }) {
  const points = data.days.map((day) => ({
    value: (metric === "cost" ? day.costComplete : day.complete) ? day.current[metric] : null,
  }));
  if (points.filter((p) => p.value !== null).length < 2) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute right-4 top-12 h-11 w-[28%] md:right-3 md:w-[23%] md:h-9 lg:right-5 lg:top-14 lg:h-12 lg:w-[30%] xl:h-14 xl:w-[34%]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={points}
          accessibilityLayer={false}
          margin={{ top: 4, bottom: 1, left: 2, right: 2 }}
        >
          <defs>
            <linearGradient id={metric} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} padding={{ bottom: 8 }} />
          <Area
            dataKey="value"
            type="monotone"
            stroke={color}
            strokeWidth={2.3}
            fill={"url(#" + metric + ")"}
            dot={false}
            strokeLinecap="round"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Metrics({ data }: { data: Analysis }) {
  return (
    <section aria-label="Key metrics" className="grid gap-3 md:grid-cols-3 lg:gap-5">
      {metrics.map(({ key, name, icon: Icon, style, color, help }) => {
        const delta = comparison(data, key);
        const partial = key === "cost" ? data.partialCost : data.partial;
        const positive = (delta?.change ?? 0) > 0;
        const Arrow = positive ? ArrowUpRight : ArrowDownRight;
        const fewer = delta && delta.count < data.days.length;
        return (
          <article className="panel relative px-5 py-4 lg:px-6 lg:py-5" key={key}>
            <div className="flex items-center gap-2.5">
              <span className={cn("grid size-8 place-items-center rounded-[10px]", style)}>
                <Icon className="size-[18px]" />
              </span>
              <h2 className="text-sm font-medium">{name}</h2>
              <Popover>
                <PopoverTrigger
                  className="-ml-2 grid size-7 relative after:absolute after:-inset-2 place-items-center text-muted-foreground hover:text-primary"
                  aria-label={"About " + name.toLowerCase()}
                >
                  <Info className="size-3.5" />
                </PopoverTrigger>
                <PopoverContent collisionPadding={12} className="space-y-2 text-sm">
                  <p className="font-semibold">
                    {name} · {format(data.current[key], key)}
                  </p>
                  <p>{help}</p>
                  {partial && (
                    <p>Some measurements are missing. The total includes only reported values.</p>
                  )}
                  {delta ? (
                    <p>
                      Comparing {format(delta.now, key)} with {format(delta.before, key)} over{" "}
                      {delta.count} matching day{delta.count === 1 ? "" : "s"} in each period.{" "}
                      {fewer && "Pairs with incomplete coverage are omitted from the change."}
                    </p>
                  ) : (
                    <p>There isn’t enough comparable data for a change.</p>
                  )}
                </PopoverContent>
              </Popover>
            </div>
            <div className="mt-2.5 text-[30px] leading-tight font-semibold tracking-[-.04em] tabular-nums md:max-lg:text-[22px] lg:text-[34px]">
              {format(data.current[key], key, true)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {delta ? (
                <>
                  <span
                    className={cn(
                      "flex items-center gap-0.5 rounded-md px-1.5 py-1 font-semibold leading-none tabular-nums",
                      key === "requests"
                        ? "bg-accent text-primary"
                        : positive
                          ? "bg-rose/10 text-destructive"
                          : "bg-teal/10 text-positive",
                    )}
                  >
                    {delta.change !== 0 && <Arrow className="size-3.5" strokeWidth={2.5} />}
                    <span className="sr-only">
                      {positive ? "Increase " : delta.change < 0 ? "Decrease " : ""}
                    </span>
                    {Math.abs(delta.change).toFixed(key === "rate" ? 2 : 1)}
                    {key === "rate" ? " pp" : "%"}
                  </span>
                  <span>
                    vs{" "}
                    {fewer
                      ? delta.count + " matched"
                      : delta.count === 1
                        ? "previous"
                        : "prior " + delta.count}{" "}
                    day{delta.count === 1 ? "" : "s"}
                  </span>
                </>
              ) : (
                <span className="py-1">
                  {data.current[key] === null ? "No measurements" : "No prior comparison"}
                </span>
              )}
              {partial && <span className="font-medium text-warning">Partial</span>}
            </div>
            <Sparkline data={data} metric={key} color={color} />
          </article>
        );
      })}
    </section>
  );
}
