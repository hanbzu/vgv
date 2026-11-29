import { describe, it, expect } from "vitest";
import { needsComputing, type StatsLog } from "src/lib/results";

describe("needsComputing", () => {
  const log: StatsLog = {
    months: {
      "2026-11": { osmDate: "2026-11-26", schools: { a: { taxonomyVersion: 1, m2: {} } } },
    },
  };

  it("skips schools already computed with this taxonomy version", () => {
    expect(needsComputing(log, "2026-11", ["a", "b"], 1)).toEqual(["b"]);
  });

  it("recomputes schools computed with another version, or all of them when forced", () => {
    expect(needsComputing(log, "2026-11", ["a"], 2)).toEqual(["a"]);
    expect(needsComputing(log, "2026-11", ["a"], 1, true)).toEqual(["a"]);
    expect(needsComputing(log, "2026-12", ["a"], 1)).toEqual(["a"]);
  });
});
