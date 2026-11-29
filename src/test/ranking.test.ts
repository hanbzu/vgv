import { describe, it, expect } from "vitest";
import { rankBars } from "src/lib/ranking";
import type { StatRow } from "src/lib/stats";

/** Stat rows from m² per category */
const stats = (m2: Partial<Record<StatRow["category"], number>>): StatRow[] => {
  const total = Object.values(m2).reduce((s, v) => s + v, 0);
  return Object.entries(m2).map(([category, v]) => ({
    category: category as StatRow["category"],
    label: category,
    m2: v,
    share: v / total,
  }));
};

describe("rankBars", () => {
  const { order, segments, reach } = rankBars([
    { name: "Small", stats: stats({ red: 10_000, gray: 50_000 }) },
    { name: "Big", stats: stats({ red: 20_000, shared: 20_000, yellow: 10_000, closed: 10_000 }) },
    { name: "Green", stats: stats({ red: 5_000, green: 30_000 }) },
  ]);

  it("ranks schools by hectares of red, least first: more car space is worse", () => {
    expect(order).toEqual(["Green", "Small", "Big"]);
  });

  it("stacks only public space, splitting shared space, with shares of the public total", () => {
    const big = segments.filter((s) => s.name === "Big");
    expect(big.map((s) => [s.category, s.x0, s.x1])).toEqual([
      ["red", 0, 3],
      ["yellow", 3, 5],
    ]);
    expect(big[0].share).toBeCloseTo(0.6);
    expect(segments.some((s) => s.category === "gray" || s.category === "closed")).toBe(false);
  });

  it("keeps each school's whole reachable area, public or not", () => {
    expect(reach).toEqual(
      new Map([
        ["Small", 6],
        ["Big", 6],
        ["Green", 3.5],
      ]),
    );
  });
});
