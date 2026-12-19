import { useState } from "react";
import { CalendarX2 } from "lucide-react";
import { analyze, shift, trendThreshold, type DateRange } from "@/lib/analytics";
import type { UsageData } from "@/lib/normalize";
import { Button } from "@/components/ui/button";
import { Filters } from "./filters";
import { Header } from "./header";
import { Insight } from "./insight";
import { Metrics } from "./metrics";
import { ServiceTable } from "./service-table";
import { Trends } from "./trends";

export function Dashboard({ data }: { data: UsageData }) {
  const { rows, issues } = data;
  const bounds = { start: rows[0].date, end: rows[rows.length - 1].date };
  const initial = {
    start: shift(bounds.end, -6) < bounds.start ? bounds.start : shift(bounds.end, -6),
    end: bounds.end,
  };
  const [range, setRange] = useState<DateRange>(initial);
  const [service, setService] = useState("");
  const names = [...new Set(rows.map((r) => r.service))].sort();
  const report = analyze(rows, range, service);

  function reset() {
    setService("");
    setRange(initial);
  }

  function inspect(name: string) {
    setService(name);
    document.getElementById("overview")?.scrollIntoView();
  }

  return (
    <div id="overview">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-background focus:p-3"
      >
        Skip to dashboard
      </a>
      <Header issues={issues} latest={bounds.end} />
      <main id="main" className="shell scroll-mt-32 space-y-5 pt-7 pb-10 lg:pt-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[28px] font-semibold tracking-[-.04em] lg:text-[32px]">
            Operations overview
          </h1>
          <Filters
            {...{ names, bounds, range, service, reset }}
            onSelect={setService}
            onRange={setRange}
            changed={!!service || range.start !== initial.start || range.end !== initial.end}
          />
        </div>

        {report.current.requests === null ? (
          <div id="services" className="panel flex flex-col items-center gap-4 px-5 py-20 text-center">
            <CalendarX2 className="text-muted-foreground" />
            <p role="status">No usage reported for {service || "these services"} in this date range.</p>
            <Button onClick={reset}>Reset filters</Button>
          </div>
        ) : (
          <>
            <Metrics data={report} />
            <div className="grid gap-5 lg:grid-cols-[minmax(0,2.1fr)_minmax(320px,1fr)]">
              <Trends data={report} />
              <Insight data={report} onInspect={inspect} />
            </div>
            <ServiceTable key={service} data={report} onInspect={inspect} />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {service
                ? "Daily error rates are compared with the corresponding days in the prior period."
                : "Trends compare error rates with the preceding period."}{" "}
              A change of at least {trendThreshold} percentage points is marked as degrading or
              improving. Incomplete periods have no trend.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
