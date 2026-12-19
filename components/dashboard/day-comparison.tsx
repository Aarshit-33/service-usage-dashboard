import type { Analysis, Metric } from "@/lib/analytics";
import { format, shortDate } from "@/lib/format";

// A single day has no time trend. A table keeps close values distinguishable.
export function DayComparison({ data, labels }: { data: Analysis; labels: Record<Metric, string> }) {
  const day = data.days[0];
  return (
    <section className="panel p-5 lg:p-6">
      <h2 className="section-title">Daily comparison</h2>
      <table className="mt-3 w-full text-right text-sm tabular-nums max-[410px]:text-xs">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="py-3 text-left font-medium">
              Metric
            </th>
            <th scope="col" className="font-medium">
              {shortDate(day.previousDate)}
            </th>
            <th scope="col" className="font-medium">
              {shortDate(day.date)}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y border-t">
          {(Object.keys(labels) as Metric[]).map((key) => (
            <tr key={key}>
              <th scope="row" className="py-2.5 text-left font-medium">
                {labels[key]}
              </th>
              <td className="px-1 text-muted-foreground">{format(day.previous[key], key)}</td>
              <td className="font-medium">{format(day.current[key], key)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!data.hasBaseline ? (
        <p className="mt-3 text-xs text-muted-foreground">No earlier data available.</p>
      ) : (
        (!day.costComplete ||
          !day.previousCostComplete ||
          !day.peakComplete ||
          !day.previousPeakComplete) && (
          <p className="mt-3 text-xs text-warning">
            Some measurements are missing. See Data quality for details.
          </p>
        )
      )}
    </section>
  );
}
