import { describe, expect, it } from "vitest";
import source from "../data/service-usage.json";
import { normalize } from "../lib/normalize";

const daily = {
  date: "2026-10-01",
  service: "api",
  region: "eu-west-1",
  requests: 100,
  errors: 5,
  p95_ms: 340,
  cost_usd: 2,
};

describe("normalize", () => {
  it("deduplicates daily records without merging regions", () => {
    const other = { ...daily, region: "us-east-1" };
    const { rows, issues } = normalize([daily, other, { ...daily }]);
    expect(rows).toEqual([daily, other]);
    expect(issues).toHaveLength(1);
    expect(issues[0].message).toMatch(/duplicate/);
  });

  it("prefers the canonical service spelling regardless of input order", () => {
    const suspect = { ...daily, service: "API", requests: 700 };
    expect(normalize([suspect, daily]).rows).toEqual([daily]);
    expect(normalize([daily, suspect]).rows).toEqual([daily]);
    expect(normalize([suspect]).rows[0].service).toBe("api");
    expect(suspect.service).toBe("API");
  });

  it("retains traffic when spend or latency cannot be used", () => {
    const row = { ...daily, cost_usd: -3, p95_ms: null };
    const { rows, issues } = normalize([row]);
    expect(rows).toEqual([{ ...row, cost_usd: null }]);
    expect(issues).toHaveLength(2);
    expect(row.cost_usd).toBe(-3);
  });

  it("identifies a missing calendar day without synthesizing traffic", () => {
    const later = { ...daily, date: "2026-10-03", requests: 0, errors: 0 };
    const { rows, issues } = normalize([later, daily]);
    expect(rows).toEqual([daily, later]);
    expect(issues).toMatchObject([{ service: "api", date: "2026-10-02" }]);
  });

  it("skips malformed rows and rejects impossible dates and counts", () => {
    const { rows, issues } = normalize([
      null,
      { ...daily, date: "2026-02-30" },
      { ...daily, requests: -1 },
      { ...daily, errors: 101 },
      daily,
    ]);
    expect(rows).toEqual([daily]);
    expect(issues).toHaveLength(4);
    expect(normalize([])).toEqual({ rows: [], issues: [] });
  });

  it("accounts for the supplied snapshot without reassigning the ambiguous row", () => {
    const { rows, issues } = normalize(source);
    expect(rows).toHaveLength(239);
    expect(new Set(rows.map((row) => row.service)).size).toBe(8);
    expect(issues).toHaveLength(6);
    const day = rows.filter((row) => row.date === "2026-10-19");
    expect(day.some((row) => row.service === "web-gateway")).toBe(false);
    expect(day.find((row) => row.service === "payments-api")?.requests).toBe(95398);
  });
});
