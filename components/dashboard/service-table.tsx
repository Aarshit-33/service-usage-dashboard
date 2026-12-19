import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bell,
  BookOpen,
  ChevronRight,
  CreditCard,
  Download,
  FileChartColumn,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Search,
  Server,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Analysis, trendThreshold } from "@/lib/analytics";
import { breakdown, csv, sortRows, type Sort } from "@/lib/breakdown";
import { format, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  search: Search,
  "auth-api": KeyRound,
  "payments-api": CreditCard,
  "media-resize": ImageIcon,
  reports: FileChartColumn,
  ledger: BookOpen,
  "web-gateway": Globe,
  notifications: Bell,
};

const metrics = [
  ["requests", "Requests"],
  ["errors", "Errors"],
  ["rate", "Error rate"],
  ["peak", "Peak daily P95"],
  ["cost", "Spend"],
] as const;

function exportRows(contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "service-usage.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Trend({ change }: { change: number | null }) {
  const degrading = change !== null && change >= trendThreshold;
  const improving = change !== null && change <= -trendThreshold;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        change === null
          ? "bg-muted text-muted-foreground"
          : degrading
            ? "bg-rose/10 text-destructive"
            : "bg-teal/10 text-positive",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {change === null ? "No comparison" : degrading ? "Degrading" : improving ? "Improving" : "Stable"}
    </span>
  );
}

export function ServiceTable({
  data,
  onInspect,
}: {
  data: Analysis;
  onInspect: (name: string) => void;
}) {
  const daily = data.services.length === 1;
  const columns = [["name", daily ? "Date" : "Service"], ...metrics] as const;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>({ key: daily ? "name" : "rate", desc: true });
  const rows = sortRows(
    breakdown(data).filter((s) => s.name.includes(query.trim().toLowerCase())),
    sort,
  );
  const SortIcon = sort.desc ? ArrowDown : ArrowUp;
  function exportCsv() {
    exportRows(csv(rows, data.days[0].date, data.days[data.days.length - 1].date));
  }

  return (
    <section
      id="services"
      aria-label="Service breakdown"
      className="panel scroll-mt-32 overflow-hidden md:scroll-mt-24"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 lg:px-6">
        <h2 className="section-title flex flex-wrap items-center gap-2.5">
          {daily ? data.services[0].name + " by day" : "Service breakdown"}
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {rows.length}
          </span>
        </h2>
        <div className={cn("flex gap-2.5", !daily && "max-sm:w-full")}>
          {!daily && (
            <div className="relative min-w-0 flex-1">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="control w-full border pr-8 pl-9 text-sm placeholder:text-muted-foreground sm:w-60"
                placeholder="Search services..."
                aria-label="Search services"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  className="absolute inset-y-0 right-0 grid w-9 place-items-center"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          )}
          <Button
            variant="outline"
            className="control ml-auto"
            aria-label="Export as CSV"
            title="Export as CSV"
            onClick={exportCsv}
            disabled={!rows.length}
          >
            <Download />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2 border-y bg-muted px-5 text-sm lg:hidden">
        <label htmlFor="sort">Sort by</label>
        <select
          id="sort"
          className="h-11 bg-muted font-medium"
          value={sort.key}
          onChange={(e) =>
            setSort({ key: e.target.value as Sort["key"], desc: e.target.value !== "name" })
          }
        >
          {columns.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <Button
          variant="ghost"
          className="ml-auto size-11"
          aria-label={sort.desc ? "Sort ascending" : "Sort descending"}
          onClick={() => setSort({ ...sort, desc: !sort.desc })}
        >
          <SortIcon />
        </Button>
      </div>
      <table className="w-full text-right text-sm tabular-nums max-lg:block lg:whitespace-nowrap">
        <thead className="border-y bg-muted/80 text-[13px] text-muted-foreground max-lg:hidden">
          <tr>
            {columns.map(([key, label]) => (
              <th
                scope="col"
                key={key}
                className="px-3 font-medium first:pl-6 first:text-left"
                aria-sort={key === sort.key ? (sort.desc ? "descending" : "ascending") : "none"}
              >
                <button
                  className={cn(
                    "inline-flex h-11 items-center gap-1.5 hover:text-primary",
                    key === sort.key && "text-foreground",
                  )}
                  onClick={() => setSort({ key, desc: key === sort.key ? !sort.desc : key !== "name" })}
                >
                  {label}
                  {sort.key === key ? (
                    <SortIcon className="size-3.5" />
                  ) : (
                    <ArrowUpDown className="size-3 opacity-60" />
                  )}
                </button>
              </th>
            ))}
            <th scope="col" className="px-4 text-left font-medium">
              Trend
            </th>
            {!daily && (
              <th scope="col">
                <span className="sr-only">Inspect</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y max-lg:block">
          {rows.map(({ name, date, current, change, region, missing }) => {
            const Icon = icons[name] ?? Server;
            return (
              <tr
                key={date ?? name}
                className="group relative transition-colors hover:bg-muted/70 max-lg:grid max-lg:grid-cols-3 max-lg:gap-y-3 max-lg:p-5 max-lg:text-left sm:max-lg:grid-cols-5"
              >
                <th
                  scope="row"
                  className="text-left font-medium max-lg:col-span-full lg:py-3 lg:pr-2 lg:pl-6"
                >
                  {date ? (
                    shortDate(date, true)
                  ) : (
                    <button
                      className="flex items-center gap-3 text-left after:absolute after:inset-0 hover:text-primary"
                      aria-label={"Inspect " + name}
                      onClick={() => onInspect(name)}
                    >
                      <span className="grid size-9 place-items-center rounded-[10px] border bg-muted text-muted-foreground">
                        <Icon className="size-[17px]" />
                      </span>
                      <span>
                        {name}
                        <span className="block text-xs font-normal text-muted-foreground">{region}</span>
                      </span>
                    </button>
                  )}
                  {missing.length > 0 && (
                    <span className="mt-1 block text-xs text-warning">{missing.join(" · ")}</span>
                  )}
                </th>
                {metrics.map(([key, label]) => (
                  <td
                    key={key}
                    className={cn(
                      "lg:px-3",
                      key === "rate" && "font-medium",
                      key === "rate" &&
                        change !== null &&
                        change >= trendThreshold &&
                        "text-destructive",
                    )}
                  >
                    <span className="block text-xs font-normal text-muted-foreground lg:hidden">
                      {label}
                    </span>
                    {format(current[key], key)}
                  </td>
                ))}
                <td className="text-left max-lg:absolute max-lg:top-6 max-lg:right-4 max-[360px]:static max-[360px]:col-span-full lg:px-4">
                  <Trend change={change} />
                </td>
                {!date && (
                  <td className="pr-5 max-lg:hidden">
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary" />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-sm">
          <p role="status">No services match your search.</p>
          <Button variant="link" onClick={() => setQuery("")}>
            Clear search
          </Button>
        </div>
      )}
    </section>
  );
}
