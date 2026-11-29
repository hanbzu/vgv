import { describe, it, expect } from "vitest";
import { parseLatLon } from "src/lib/places";

describe("parseLatLon", () => {
  it("reads coordinates copied from a map, with or without a comma", () => {
    expect(parseLatLon("41.47387, 2.07917")).toEqual({ lat: 41.47387, lon: 2.07917 });
    expect(parseLatLon(" 41.47 2.07 ")).toEqual({ lat: 41.47, lon: 2.07 });
  });

  it("rejects text and out-of-range values", () => {
    expect(parseLatLon("Sant Cugat")).toBeNull();
    expect(parseLatLon("141.4, 2.0")).toBeNull();
  });
});
