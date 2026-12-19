import { describe, expect, it } from "vitest";
import raw from "../data/service-usage.json";
import { analyze, comparison } from "../lib/analytics";
import { breakdown, csv, sortRows } from "../lib/breakdown";
import { normalize } from "../lib/normalize";

const { rows } = normalize(raw);
const week = { start: "2026-10-24", end: "2026-10-30" };
const full = { start: "2026-10-01", end: "2026-10-30" };

describe("matched comparisons", () => {
  it("omits both Oct 19 and its counterpart Oct 26 from the change only", () => {
    const report = analyze(rows, week);
    expect(report.current.requests).toEqual(10454127);
    expect(comparison(report, "requests")).toMatchObject({
      before: 9890466 - 1049175,
      now: 10454127 - 1593917,
      count: 6,
    });
    expect(comparison(report, "rate")?.change).toBeCloseTo(0.26, 2);
    expect(comparison(analyze(rows, week, "search"), "rate")?.count).toBe(7);
  });

  it("does not manufacture history for the first 30 days", () => {
    const report = analyze(rows, full);
    expect(comparison(report, "cost")).toBeNull();
    expect(report.current).toMatchObject({ requests: 44229319, errors: 167518, cost: 16713.25 });
    expect(report.alert).toBeUndefined();
  });

  it("excludes an unknown cost without losing corresponding traffic", () => {
    const report = analyze(rows, { start: "2026-10-08", end: "2026-10-10" }, "search");
    expect(comparison(report, "cost")?.count).toBe(2);
    expect(comparison(report, "requests")?.count).toBe(3);
  });
});

describe("service breakdown", () => {
  it("keeps coverage notes with the exported service totals", () => {
    const data = breakdown(analyze(rows, full));
    const exported = csv(data, full.start, full.end);
    expect(exported.split("\r\n")).toHaveLength(9);
    expect(exported).toMatch(/search,.*Missing spend/);
    expect(exported).toMatch(/web-gateway,.*Missing day/);
  });
  it("sorts missing measurements last in both directions", () => {
    const days = breakdown(analyze(rows, full, "media-resize"));
    expect(days).toHaveLength(30);
    for (const desc of [true, false]) {
      expect(sortRows(days, { key: "peak", desc }).at(-1)?.date).toBe("2026-10-05");
    }
  });
});
