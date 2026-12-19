import { describe, expect, it } from "vitest";
import raw from "../data/service-usage.json";
import { analyze, summarize } from "../lib/analytics";
import { normalize } from "../lib/normalize";

const rows = normalize(raw).rows;
const week = { start: "2026-10-24", end: "2026-10-30" };

describe("summarize", () => {
  it("weights errors by requests and uses the highest available daily P95", () => {
    const totals = summarize([
      { ...rows[0], requests: 10, errors: 1, p95_ms: 300, cost_usd: 0.1 },
      { ...rows[1], requests: 90, errors: 0, p95_ms: 100, cost_usd: 0.2 },
      { ...rows[2], requests: 0, errors: 0, p95_ms: null, cost_usd: null },
    ]);
    expect(totals).toMatchObject({ requests: 100, errors: 1, rate: 1, peak: 300, cost: 0.3 });
  });

  it("distinguishes no observations from zero requests", () => {
    expect(summarize([]).requests).toBeNull();
    const idle = { ...rows[0], requests: 0, errors: 0, p95_ms: null, cost_usd: null };
    expect(summarize([idle])).toMatchObject({ requests: 0, rate: null, peak: null, cost: null });
  });
});

describe("analyze", () => {
  it("compares the inclusive range with the immediately preceding week", () => {
    const result = analyze(rows, week, "");
    expect(result.services).toHaveLength(8);
    expect(result.current).toMatchObject({ requests: 10_454_127, errors: 62_655, cost: 3974.71 });
    expect(result.previous).toMatchObject({ requests: 9_890_466, errors: 34_393, cost: 3776.71 });
    expect(result.alert?.name).toBe("search");
  });

  it("applies the service filter to totals, chart data and comparisons", () => {
    const search = analyze(rows, week, "search");
    expect(search.services.map((s) => s.name)).toEqual(["search"]);
    expect(search.current.rate).toBeCloseTo(2.69508, 5);
    expect(search.previous.rate).toBeCloseTo(0.84051, 5);
    expect(search.days).toHaveLength(7);
    expect(search.days[6].current.errors).toBe(9911);
  });

  it("preserves gaps on the calendar and suppresses alerts with incomplete history", () => {
    const gateway = analyze(rows, { start: "2026-10-18", end: "2026-10-20" }, "web-gateway");
    expect(gateway.days[1]).toMatchObject({ date: "2026-10-19", current: { requests: null } });
    const incomplete = rows.filter((row) => row.date !== "2026-10-19");
    expect(analyze(incomplete, week, "search").alert).toBeUndefined();
  });

  it("flags the largest rise of at least half a percentage point", () => {
    const day = { start: "2026-10-02", end: "2026-10-02" };
    const samples = [4, 5, 8].flatMap((errors) => {
      const baseline = {
        ...rows[0],
        date: "2026-10-01",
        service: `api-${errors}`,
        requests: 1000,
        errors: 0,
      };
      return [baseline, { ...baseline, date: day.start, errors }];
    });
    expect(analyze(samples, day, "api-4").alert).toBeUndefined();
    expect(analyze(samples, day, "api-5").alert?.name).toBe("api-5");
    expect(analyze(samples, day, "").alert?.name).toBe("api-8");
  });
});
