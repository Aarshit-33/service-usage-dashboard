import { z } from "zod";

const identity = z.object({
  date: z.iso.date(),
  service: z.string().trim().min(1),
  region: z.string().trim().min(1),
});

// An unusable cost or latency should not discard valid request and error counts.
const usage = identity
  .extend({
    requests: z.int().nonnegative(),
    errors: z.int().nonnegative(),
    p95_ms: z.number().nonnegative().nullable().catch(null),
    cost_usd: z.number().nullable().catch(null),
  })
  .refine((row) => row.errors <= row.requests);

export type UsageRow = z.infer<typeof usage>;
export type Issue = { date: string; service: string; message: string };
export type UsageData = { rows: UsageRow[]; issues: Issue[] };

function recordKey({ date, service, region }: UsageRow) {
  return JSON.stringify([date, service.toLowerCase(), region]);
}

// Each service/region is expected to report daily. Missing days are not zero traffic.
function coverageIssues(rows: UsageRow[], records: Map<string, UsageRow>): Issue[] {
  if (!rows.length) return [];
  const streams = new Map<string, UsageRow>();
  for (const row of rows) {
    streams.set(JSON.stringify([row.service, row.region]), row);
  }

  const issues: Issue[] = [];
  const end = new Date(rows[rows.length - 1].date);
  for (const stream of streams.values()) {
    const day = new Date(rows[0].date);
    while (day <= end) {
      const date = day.toISOString().slice(0, 10);
      if (!records.has(recordKey({ ...stream, date }))) {
        issues.push({
          date,
          service: stream.service,
          message: `No usage record for ${stream.region}. Totals are partial.`,
        });
      }
      day.setUTCDate(day.getUTCDate() + 1);
    }
  }
  return issues;
}

export function normalize(input: unknown): UsageData {
  if (!Array.isArray(input)) throw new TypeError("Expected an array of daily usage records");

  const issues: Issue[] = [];
  const records = new Map<string, UsageRow>();

  for (const raw of input) {
    const parsed = usage.safeParse(raw);
    if (!parsed.success) {
      const id = identity.safeParse(raw).data;
      issues.push({
        date: id?.date ?? "",
        service: id?.service.toLowerCase() ?? "Unknown service",
        message: "Skipped a record with an invalid identifier, date or traffic count.",
      });
      continue;
    }

    const row = parsed.data;
    const id = recordKey(row);
    const existing = records.get(id);
    if (!existing) {
      records.set(id, row);
      continue;
    }

    const { date } = row;
    const service = row.service.toLowerCase();
    if (JSON.stringify(existing) === JSON.stringify(row)) {
      issues.push({ date, service, message: "Removed a duplicate daily record." });
      continue;
    }

    // Prefer the canonical spelling regardless of input order. Never infer another
    // service's identity from traffic volume, even if that service has a gap.
    const preferNew = row.service === service && existing.service !== service;
    if (preferNew) records.set(id, row);
    const ignored = preferNew ? existing : row;
    issues.push({
      date,
      service,
      message: `Excluded a conflicting “${ignored.service}” record with ${ignored.requests.toLocaleString("en-US")} requests.`,
    });
  }

  const rows = [...records.values()]
    .map((row) => ({ ...row, service: row.service.toLowerCase() }))
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const row of rows) {
    const { date, service } = row;
    if (row.p95_ms === null) {
      issues.push({
        date,
        service,
        message: "P95 latency unavailable. Other measurements are included.",
      });
    }
    if (row.cost_usd !== null && row.cost_usd < 0) {
      issues.push({
        date,
        service,
        message: `Excluded a negative cost of −$${Math.abs(row.cost_usd).toFixed(2)} from spend.`,
      });
      row.cost_usd = null;
    } else if (row.cost_usd === null) {
      issues.push({ date, service, message: "Excluded a missing or invalid cost from spend." });
    }
  }

  issues.push(...coverageIssues(rows, records));
  return { rows, issues: issues.sort((a, b) => a.date.localeCompare(b.date)) };
}
