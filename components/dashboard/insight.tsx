import { ArrowRight, ArrowUpRight, ChartNoAxesCombined, TriangleAlert } from "lucide-react";
import type { Analysis } from "@/lib/analytics";
import { format, serviceTitle } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Props = { data: Analysis; onInspect: (name: string) => void };

export function Insight({ data, onInspect }: Props) {
  const { alert, services, current, days } = data;
  const selected = services.length === 1;
  const focus =
    alert ?? [...services].sort((a, b) => Number(b.current.errors) - Number(a.current.errors))[0];
  const title = serviceTitle(focus.name);
  const share = current.errors
    ? ((100 * (focus.current.errors ?? 0)) / current.errors).toFixed(1)
    : null;
  const comparing = focus.change !== null;
  const period = days.length === 1 ? "day" : days.length + " days";

  let description = selected
    ? format(current.errors, "errors") +
      " errors across " +
      format(current.requests, "requests") +
      " requests in the selected period."
    : share
      ? title + " accounts for " + share + "% of all recorded errors in this period."
      : "No errors recorded for the selected services.";
  if (selected && alert)
    description =
      "Error rate increased by " +
      alert.change?.toFixed(2) +
      " percentage points compared with the previous " +
      period +
      ".";

  return (
    <aside
      className={cn(
        "panel relative flex flex-col overflow-hidden p-5 lg:p-6",
        alert && "attention max-lg:order-first",
      )}
    >
      <div
        className={cn(
          "mb-4 flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
          alert ? "bg-amber-500/15 text-warning" : "bg-accent text-primary",
        )}
      >
        {alert ? <TriangleAlert className="size-3.5" /> : <ChartNoAxesCombined className="size-3.5" />}
        {alert ? "Needs attention" : selected ? "Service summary" : "Error breakdown"}
      </div>
      <h2 className="text-[21px] leading-tight font-semibold tracking-[-.03em]">
        {title}
        {alert ? " is degrading" : !selected && share ? " has the most errors" : ""}
      </h2>
      <p className="mt-2 text-sm leading-[1.55] text-muted-foreground">{description}</p>
      <dl className="my-5 space-y-3 text-sm">
        {(["rate", "peak"] as const).map((key) => (
          <div className="flex flex-wrap items-center justify-between gap-2" key={key}>
            <dt className="text-muted-foreground">{key === "rate" ? "Error rate" : "Peak daily P95"}</dt>
            <dd className="flex items-center gap-2 tabular-nums">
              {comparing && (
                <>
                  <span className="text-muted-foreground">
                    <span className="sr-only">Previous </span>
                    {format(focus.previous[key], key)}
                  </span>
                  <ArrowRight className="size-3.5 text-muted-foreground" />
                </>
              )}
              <span className={cn("font-semibold", alert && key === "rate" && "text-destructive")}>
                <span className="sr-only">Current </span>
                {format(focus.current[key], key)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <Button
        variant="outline"
        className="control mt-auto w-full"
        onClick={() => onInspect(selected ? "" : focus.name)}
      >
        {selected ? "View all services" : "View " + focus.name + " details"}
        {selected ? <ArrowRight /> : <ArrowUpRight />}
      </Button>
    </aside>
  );
}
