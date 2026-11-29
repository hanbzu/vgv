import ClipperLib from "clipper-lib";
import { describe, expect, it } from "vitest";
import { clip, ClipType } from "src/lib/clipper";
import RING from "./fixtures/clipper-ring.json";

/** Total area of Clipper paths, in m² (paths are in centimetres) */
const m2 = (paths: { X: number; Y: number }[][]) => paths.reduce((s, p) => s + ClipperLib.Clipper.Area(p), 0) / 1e4;

describe("clip", () => {
  // A red outline from Institut Joaquima Pla i Farreras (Nov 2026 OSM), which
  // rings Plaça Cerdà. Raw clipper-lib returned −48,573 m² for it and filled the
  // park in red; native Clipper (pyclipper) gives 54,416 m².
  it("agrees with native Clipper on a ring with repeated vertices", () => {
    const ring = RING.map(([X, Y]) => ({ X, Y }));
    expect(m2(clip(ClipType.ctDifference, [ring], []))).toBeCloseTo(54_416, -1);
  });
});
