import { describe, it, expect } from "vitest";
import { indicators, streetLengths } from "src/lib/indicators";

// About 111 m per 0.001° of latitude; the area is a 200 m square around the centre
const C = { lat: 41, lon: 2 };
const AREA = [
  [
    [
      [-100, -100],
      [100, -100],
      [100, 100],
      [-100, 100],
      [-100, -100],
    ] as [number, number][],
  ],
];

/** OSM XML with one north–south way through the centre, 0.004° (≈444 m) long */
const osm = (tags: string, nodeTags = "") => `<osm>
  <node id="1" lat="40.998" lon="2"/>
  <node id="2" lat="41" lon="2">${nodeTags}</node>
  <node id="3" lat="41.002" lon="2"/>
  <way id="9"><nd ref="1"/><nd ref="2"/><nd ref="3"/>${tags}</way>
</osm>`;

describe("streetLengths", () => {
  it("measures only the part of a street inside the area, on both axes", () => {
    const s = streetLengths(osm(`<tag k="highway" v="residential"/>`), C, AREA);
    expect(s.C3).toBeGreaterThan(195);
    expect(s.C3).toBeLessThan(205);
    expect(s.V2).toBe(s.C3);
    expect(s.C0 + s.C1 + s.C2 + s.V0 + s.V1).toBe(0);
  });

  it("reads the levels from the street's tags and its points", () => {
    const s = streetLengths(osm(`<tag k="highway" v="residential"/>`, `<tag k="traffic_calming" v="table"/>`), C, AREA);
    expect(s.V1).toBeGreaterThan(0);
    const p = streetLengths(osm(`<tag k="highway" v="pedestrian"/>`), C, AREA);
    expect(p.C0).toBeGreaterThan(0);
    expect(p.V0).toBe(p.C0);
  });

  it("leaves out footways and paths", () => {
    const s = streetLengths(osm(`<tag k="highway" v="footway"/>`), C, AREA);
    expect(Object.values(s).every((m) => m === 0)).toBe(true);
  });
});

describe("indicators", () => {
  it("gives shares of street length and the space for people, shared counting half", () => {
    const i = indicators(
      { red: 600, shared: 200, yellow: 100, green: 100, gray: 5000 },
      { C0: 10, C1: 30, C2: 20, C3: 40, V0: 10, V1: 10, V2: 80 },
    );
    expect(i.fewCars).toBeCloseTo(0.4);
    expect(i.slow).toBeCloseTo(0.2);
    expect(i.peopleHa).toBeCloseTo(0.03);
    expect(i.peopleShare).toBeCloseTo(0.3);
  });
});
