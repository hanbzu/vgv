import { describe, it, expect } from "vitest";
import { reach, walkGraph, type Graph } from "src/lib/walk";

/** Total length of a list of polylines */
const length = (lines: [number, number][][]) =>
  lines.reduce((s, l) => s + l.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), 0);

// A cross of four 100 m arms around (0,0), plus a 300 m spur east of the east arm
//
//              n (0,-100)
//              │
//   w ─────── c ─────── e ────────────── f
// (-100,0)   (0,0)    (100,0)          (400,0)
//              │
//              s (0,100)
const graph: Graph = {
  nodes: new Map([
    ["c", [0, 0]],
    ["n", [0, -100]],
    ["s", [0, 100]],
    ["e", [100, 0]],
    ["w", [-100, 0]],
    ["f", [400, 0]],
  ]),
  edges: [
    ["c", "n"],
    ["c", "s"],
    ["c", "e"],
    ["c", "w"],
    ["e", "f"],
  ],
};

describe("reach", () => {
  it("keeps whole edges within the budget and cuts the edge where it runs out", () => {
    const lines = reach(graph, [0, 0], 150);
    // 4 arms of 100 m, plus 50 m of the spur
    expect(length(lines)).toBeCloseTo(450);
    const far = Math.max(...lines.flat().map(([x]) => x));
    expect(far).toBeCloseTo(150);
  });

  it("starts from the nearest point on the network, not only from nodes", () => {
    // Start 20 m south of the middle of the spur: 150 m east to f is beyond 100 m budget
    const lines = reach(graph, [250, 20], 100);
    expect(length(lines)).toBeCloseTo(200);
    const xs = lines.flat().map(([x]) => x);
    expect(Math.min(...xs)).toBeCloseTo(150);
    expect(Math.max(...xs)).toBeCloseTo(350);
  });

  it("starts from the main network, not from a stray path nearer the start", () => {
    // A 10 m path 5 m from the start, connected to nothing
    const stray: Graph = {
      nodes: new Map([...graph.nodes, ["x", [50, 50]], ["y", [60, 50]]]),
      edges: [...graph.edges, ["x", "y"]],
    };
    const lines = reach(stray, [55, 45], 100);
    expect(lines.flat().some(([, y]) => y === 50)).toBe(false);
    expect(length(lines)).toBeGreaterThan(200);
  });

  it("returns nothing for an empty network", () => {
    expect(reach({ nodes: new Map(), edges: [] }, [0, 0], 100)).toEqual([]);
  });
});

describe("walkGraph", () => {
  const center = { lat: 41.47, lon: 2.08 };
  const osm = (wayTags: string) =>
    `<osm><node id="1" lat="41.47" lon="2.08"/><node id="2" lat="41.471" lon="2.08"/>` +
    `<way id="9"><nd ref="1"/><nd ref="2"/>${wayTags}</way></osm>`;

  it("links the nodes of walkable ways", () => {
    const g = walkGraph(osm(`<tag k="highway" v="footway"/>`), center);
    expect(g.edges).toEqual([["1", "2"]]);
    expect(g.nodes.get("2")![1]).toBeCloseTo(-110.574, 1);
  });

  it("leaves out motorways and ways closed to people on foot", () => {
    expect(walkGraph(osm(`<tag k="highway" v="motorway"/>`), center).edges).toEqual([]);
    expect(walkGraph(osm(`<tag k="highway" v="residential"/><tag k="foot" v="no"/>`), center).edges).toEqual([]);
    expect(walkGraph(osm(`<tag k="highway" v="service"/><tag k="access" v="private"/>`), center).edges).toEqual([]);
  });
});
