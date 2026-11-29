import { describe, it, expect } from "vitest";
import { compose } from "src/lib/compose";
import { studySquare } from "src/lib/geo";
import { computeStats, leaveOut, splitShared, toCsv, type StatRow } from "src/lib/stats";

describe("computeStats", () => {
  it("splits the study square into shares that add up to 1", () => {
    const layers = compose(
      [
        {
          category: "red",
          polygon: [
            [
              [-5, -5],
              [0, -5],
              [0, 5],
              [-5, 5],
              [-5, -5],
            ],
          ],
        },
      ],
      [studySquare(10)],
    );
    const rows = computeStats(layers);
    const red = rows.find((r) => r.category === "red")!;
    const residual = rows.find((r) => r.category === "residual")!;
    expect(red.m2).toBeCloseTo(50);
    expect(red.share).toBeCloseTo(0.5);
    expect(residual.share).toBeCloseTo(0.5);
    expect(rows.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1);
  });
});

describe("toCsv", () => {
  it("writes a header, rounded m² and percentages with one decimal", () => {
    const csv = toCsv([{ category: "red", label: 'Vermell: "cotxes"', m2: 1234.56, share: 0.12345 }]);
    expect(csv).toBe('categoria,etiqueta,m2,percentatge\nred,"Vermell: ""cotxes""",1235,12.3\n');
  });
});

describe("splitShared", () => {
  const row = (category: StatRow["category"], m2: number): StatRow => ({
    category,
    label: category,
    m2,
    share: m2 / 100,
  });

  it("moves half of the shared area to cars and half to people", () => {
    const out = splitShared([row("red", 20), row("shared", 10), row("yellow", 30), row("gray", 40)]);
    expect(out.map((r) => [r.category, r.m2, r.share])).toEqual([
      ["red", 25, 0.25],
      ["yellow", 35, 0.35],
      ["gray", 40, 0.4],
    ]);
  });
});

describe("leaveOut", () => {
  const rows: StatRow[] = [
    { category: "red", label: "r", m2: 30, share: 0.3 },
    { category: "yellow", label: "y", m2: 10, share: 0.1 },
    { category: "gray", label: "g", m2: 40, share: 0.4 },
    { category: "residual", label: "p", m2: 20, share: 0.2 },
  ];

  it("drops the categories and rescales the rest to add up to 1", () => {
    const out = leaveOut(rows, ["gray", "residual"]);
    expect(out.map((r) => r.category)).toEqual(["red", "yellow"]);
    expect(out[0].share).toBeCloseTo(0.75);
    expect(out[1].share).toBeCloseTo(0.25);
    expect(out[0].m2).toBe(30);
  });

  it("leaves the rows alone when nothing is left out", () => {
    expect(leaveOut(rows, [])).toEqual(rows);
  });
});
