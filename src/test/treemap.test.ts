import { describe, it, expect } from "vitest";
import { treemap } from "src/lib/treemap";

const items = [
  { key: "c", value: 10 },
  { key: "a", value: 50 },
  { key: "z", value: 0 },
  { key: "b", value: 30 },
  { key: "d", value: 10 },
];

describe("treemap", () => {
  const tiles = treemap(items, 300, 200);
  const area = (t: (typeof tiles)[number]) => (t.x1 - t.x0) * (t.y1 - t.y0);

  it("drops empty items and gives each tile an area proportional to its value", () => {
    expect(tiles.map((t) => t.key).sort()).toEqual(["a", "b", "c", "d"]);
    for (const t of tiles) expect(area(t)).toBeCloseTo((t.value / 100) * 300 * 200);
  });

  it("puts the largest item in the top-left corner", () => {
    const a = tiles.find((t) => t.key === "a")!;
    expect([a.x0, a.y0]).toEqual([0, 0]);
  });

  it("keeps every tile inside the box", () => {
    for (const t of tiles) {
      expect(t.x0).toBeGreaterThanOrEqual(0);
      expect(t.y0).toBeGreaterThanOrEqual(0);
      expect(t.x1).toBeLessThanOrEqual(300 + 1e-9);
      expect(t.y1).toBeLessThanOrEqual(200 + 1e-9);
    }
  });

  it("returns nothing when every value is zero", () => {
    expect(treemap([{ key: "a", value: 0 }], 100, 100)).toEqual([]);
  });
});
