import { describe, it, expect } from "vitest";
import { compose } from "src/lib/compose";
import { studySquare } from "src/lib/geo";
import { multiPolygonArea, type Polygon } from "src/lib/geo";

/** An axis-aligned rectangle polygon in local metres */
function rect(x0: number, y0: number, x1: number, y1: number): Polygon {
  return [
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0],
    ],
  ];
}

describe("compose", () => {
  it("fills unclaimed ground with residual green", () => {
    const layers = compose([], [studySquare(10)]);
    expect(multiPolygonArea(layers.residual)).toBeCloseTo(100);
    expect(layers.red).toEqual([]);
  });

  it("gives overlapping ground to the higher-priority category", () => {
    // A 4×10 road and a 6×10 sidewalk overlapping by 2 m
    const layers = compose(
      [
        { category: "yellow", polygon: rect(-1, -5, 5, 5) },
        { category: "red", polygon: rect(-5, -5, -1 + 2, 5) },
      ],
      [studySquare(10)],
    );
    expect(multiPolygonArea(layers.red)).toBeCloseTo(60);
    expect(multiPolygonArea(layers.yellow)).toBeCloseTo(40);
    expect(multiPolygonArea(layers.residual)).toBeCloseTo(0);
  });

  it("clips everything to the study square", () => {
    const layers = compose([{ category: "gray", polygon: rect(0, 0, 50, 50) }], [studySquare(10)]);
    expect(multiPolygonArea(layers.gray)).toBeCloseTo(25);
    expect(multiPolygonArea(layers.residual)).toBeCloseTo(75);
  });

  it("merges pieces of the same category without double counting", () => {
    const layers = compose(
      [
        { category: "green", polygon: rect(-5, -5, 1, 5) },
        { category: "green", polygon: rect(-1, -5, 5, 5) },
      ],
      [studySquare(10)],
    );
    expect(multiPolygonArea(layers.green)).toBeCloseTo(100);
  });

  it("lets closed ground give way to everything else", () => {
    // A roundabout centre overlapping the carriageway around it by 2 m
    const layers = compose(
      [
        { category: "closed", polygon: rect(-5, -5, 1, 5) },
        { category: "red", polygon: rect(-1, -5, 5, 5) },
      ],
      [studySquare(10)],
    );
    expect(multiPolygonArea(layers.red)).toBeCloseTo(60);
    expect(multiPolygonArea(layers.closed)).toBeCloseTo(40);
  });

  it("skips a broken polygon instead of failing the whole map", () => {
    const broken: Polygon = [[[0, 0]]];
    const layers = compose(
      [
        { category: "gray", polygon: broken },
        { category: "gray", polygon: rect(-5, -5, 0, 5) },
      ],
      [studySquare(10)],
    );
    expect(multiPolygonArea(layers.gray)).toBeCloseTo(50);
  });
});

describe("compose with Catastro blocks", () => {
  it("fills a pedestrian street from block to block, not just the footway's guessed width", () => {
    const blocks = [rect(-50, -50, -4, 50), rect(4, -50, 50, 50)];
    const footway = { category: "yellow" as const, polygon: rect(-1, -50, 1, 50), street: true };
    const layers = compose([footway], [studySquare(100)], blocks);
    expect(multiPolygonArea(layers.yellow)).toBeCloseTo(800, -1);
  });

  it("counts unclaimed ground inside a block as not accessible, and only the rest as no data", () => {
    // A block on the west half; the east half has nothing mapped and no block
    const blocks = [rect(-50, -50, 0, 50)];
    const layers = compose([], [studySquare(100)], blocks);
    expect(multiPolygonArea(layers.closed)).toBeCloseTo(5000, -1);
    expect(multiPolygonArea(layers.residual)).toBeCloseTo(5000, -1);
  });

  it("fills the strip between the carriageway and the block line on both sides", () => {
    const blocks = [rect(-50, -50, 50, -10), rect(-50, 10, 50, 50)];
    const road = { category: "red" as const, polygon: rect(-50, -5, 50, 5), street: true };
    const layers = compose([road], [studySquare(100)], blocks);
    expect(multiPolygonArea(layers.red)).toBeCloseTo(1000, -1);
    expect(multiPolygonArea(layers.yellow)).toBeCloseTo(1000, -1);
  });

  it("leaves open ground alone where no block is near the street", () => {
    const blocks = [rect(-50, 40, 50, 50)];
    const road = { category: "red" as const, polygon: rect(-50, -3, 50, 3), street: true };
    const layers = compose([road], [studySquare(100)], blocks);
    expect(multiPolygonArea(layers.yellow)).toBeCloseTo(0);
  });

  it("does not fill from area pieces such as playgrounds, only from streets", () => {
    const blocks = [rect(-50, -50, -4, 50), rect(4, -50, 50, 50)];
    const playground = { category: "yellow" as const, polygon: rect(-1, -50, 1, 50) };
    const layers = compose([playground], [studySquare(100)], blocks);
    expect(multiPolygonArea(layers.yellow)).toBeCloseTo(200, -1);
  });

  it("fills a living street as shared space, not as pedestrian space", () => {
    const blocks = [rect(-50, -50, -4, 50), rect(4, -50, 50, 50)];
    const livingStreet = { category: "shared" as const, polygon: rect(-1.5, -50, 1.5, 50), street: true };
    const layers = compose([livingStreet], [studySquare(100)], blocks);
    expect(multiPolygonArea(layers.shared)).toBeCloseTo(800, -1);
    expect(multiPolygonArea(layers.yellow)).toBeCloseTo(0);
  });
});
