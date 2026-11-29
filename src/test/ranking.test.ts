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
  const { order, segments } = rankBars([
    { name: "Small", stats: stats({ red: 10_000, gray: 10_000 }) },
    { name: "Big", stats: stats({ red: 20_000, shared: 20_000, yellow: 10_000 }) },
  ]);

  it("ranks schools by hectares reached, largest first", () => {
    expect(order).toEqual(["Big", "Small"]);
  });

  it("stacks segments end to end in hectares, splitting shared space", () => {
    const big = segments.filter((s) => s.name === "Big");
    expect(big.map((s) => [s.category, s.x0, s.x1])).toEqual([
      ["red", 0, 3],
      ["yellow", 3, 5],
    ]);
    expect(big[0].share).toBeCloseTo(0.6);
  });
});
