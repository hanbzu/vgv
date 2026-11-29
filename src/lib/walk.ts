import { project, type Center, type Pair } from "src/lib/geo";

/**
 * The 5-minute walk around the school, along the OSM network:
 *
 *   OSM ways ──walkGraph()──▶ nodes + edges (metres)
 *            ──reach(start, 375 m)──▶ walked polylines ──(buffer, see pipeline)──▶ study area
 *
 * Distances are network distances: a block that is close as the crow flies but
 * only reachable round a long detour stays out.
 */

/** Walking speed (km/h) and time (min): 4.5 km/h for 5 minutes is 375 m */
export const WALK_KMH = 4.5;
export const WALK_MIN = 5;
export const WALK_METRES = (WALK_KMH * 1000 * WALK_MIN) / 60;

/**
 * Metres either side of every walked street that count as reached: the
 * street's own width, its sidewalks and the facades along it.
 */
export const WALK_BUFFER = 25;

export type Graph = { nodes: Map<string, Pair>; edges: [string, string][] };

/** Ways people can't walk along: fast roads and things that aren't roads yet */
const NOT_WALKABLE = new Set([
  "motorway",
  "motorway_link",
  "trunk",
  "trunk_link",
  "construction",
  "proposed",
  "raceway",
  "bus_guideway",
  "abandoned",
]);

/** True when an OSM way with these tags can be walked along */
function walkable(tags: Record<string, string>): boolean {
  if (!tags.highway || NOT_WALKABLE.has(tags.highway)) return false;
  if (tags.foot === "no") return false;
  const closed = tags.access === "no" || tags.access === "private";
  return !closed || tags.foot === "yes" || tags.foot === "designated";
}

/** The walkable network in OSM XML, projected to local metres */
export function walkGraph(xml: string, center: Center): Graph {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const nodes = new Map<string, Pair>();
  for (const n of doc.querySelectorAll("node"))
    nodes.set(n.getAttribute("id")!, project([Number(n.getAttribute("lon")), Number(n.getAttribute("lat"))], center));

  const used = new Map<string, Pair>();
  const edges: [string, string][] = [];
  for (const w of doc.querySelectorAll("way")) {
    const tags: Record<string, string> = {};
    for (const t of w.querySelectorAll("tag")) tags[t.getAttribute("k")!] = t.getAttribute("v")!;
    if (!walkable(tags)) continue;
    const refs = [...w.querySelectorAll("nd")].map((nd) => nd.getAttribute("ref")!).filter((r) => nodes.has(r));
    for (let i = 1; i < refs.length; i++) {
      edges.push([refs[i - 1], refs[i]]);
      used.set(refs[i - 1], nodes.get(refs[i - 1])!).set(refs[i], nodes.get(refs[i])!);
    }
  }
  return { nodes: used, edges };
}

/** Distance between two points */
const dist = (a: Pair, b: Pair) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Point a fraction `t` of the way from a to b */
const along = (a: Pair, b: Pair, t: number): Pair => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/**
 * Indices of the edges in the largest connected piece of the network (by
 * length): the town's streets, as opposed to stray paths and private drives
 * that OSM leaves unconnected.
 */
function mainNetwork(graph: Graph): Set<number> {
  const { nodes, edges } = graph;
  const parent = new Map<string, string>();
  /** The representative of a node's piece (union-find with path halving) */
  const find = (a: string): string => {
    while (parent.get(a) !== undefined && parent.get(a) !== a) {
      parent.set(a, parent.get(parent.get(a)!)!);
      a = parent.get(a)!;
    }
    return a;
  };
  for (const [u, v] of edges) {
    if (!parent.has(u)) parent.set(u, u);
    if (!parent.has(v)) parent.set(v, v);
    parent.set(find(u), find(v));
  }
  const size = new Map<string, number>();
  for (const [u, v] of edges) {
    const r = find(u);
    size.set(r, (size.get(r) ?? 0) + dist(nodes.get(u)!, nodes.get(v)!));
  }
  const biggest = [...size].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  return new Set(edges.flatMap(([u], i) => (find(u) === biggest ? [i] : [])));
}

/**
 * Everything reachable within `budget` metres of walking from `start`, as
 * polylines. The walk starts at the nearest point of the main network (the
 * school gate is usually off the street line, and a stray path nearer the
 * gate would trap the walk), and an edge only partly within reach is cut
 * where the budget runs out.
 */
export function reach(graph: Graph, start: Pair, budget: number): Pair[][] {
  const { nodes, edges } = graph;
  if (!edges.length) return [];

  // Snap the start to the closest point on the main network
  const main = mainNetwork(graph);
  let best = { i: 0, t: 0, d: Infinity };
  edges.forEach(([u, v], i) => {
    if (!main.has(i)) return;
    const a = nodes.get(u)!;
    const b = nodes.get(v)!;
    const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
    const t = len2
      ? Math.max(0, Math.min(1, ((start[0] - a[0]) * (b[0] - a[0]) + (start[1] - a[1]) * (b[1] - a[1])) / len2))
      : 0;
    const d = dist(start, along(a, b, t));
    if (d < best.d) best = { i, t, d };
  });

  const adj = new Map<string, [string, number][]>();
  for (const [u, v] of edges) {
    const len = dist(nodes.get(u)!, nodes.get(v)!);
    adj.set(u, [...(adj.get(u) ?? []), [v, len]]);
    adj.set(v, [...(adj.get(v) ?? []), [u, len]]);
  }

  // Dijkstra from both ends of the snapped edge (a few thousand nodes: a linear scan is fine)
  const [su, sv] = edges[best.i];
  const a = nodes.get(su)!;
  const b = nodes.get(sv)!;
  const snap = along(a, b, best.t);
  const done = new Map<string, number>();
  const open = new Map<string, number>([
    [su, dist(snap, a)],
    [sv, dist(snap, b)],
  ]);
  while (open.size) {
    let [id, d] = [...open][0];
    for (const [k, v] of open) if (v < d) [id, d] = [k, v];
    open.delete(id);
    if (d > budget) break;
    done.set(id, d);
    for (const [next, len] of adj.get(id) ?? []) {
      if (done.has(next)) continue;
      const nd = d + len;
      if (nd < (open.get(next) ?? Infinity)) open.set(next, nd);
    }
  }

  const lines: Pair[][] = [];
  // The snapped edge: walk out from the start in both directions
  const lenA = dist(snap, a);
  const lenB = dist(snap, b);
  lines.push([snap, along(snap, a, Math.min(1, budget / (lenA || 1)))]);
  lines.push([snap, along(snap, b, Math.min(1, budget / (lenB || 1)))]);

  edges.forEach(([u, v], i) => {
    if (i === best.i) return;
    const p = nodes.get(u)!;
    const q = nodes.get(v)!;
    const len = dist(p, q);
    const left = budget - (done.get(u) ?? Infinity); // metres still to walk on arrival at u
    const right = budget - (done.get(v) ?? Infinity);
    if (left <= 0 && right <= 0) return;
    if (left + right >= len) lines.push([p, q]);
    else {
      if (left > 0) lines.push([p, along(p, q, left / len)]);
      if (right > 0) lines.push([q, along(q, p, right / len)]);
    }
  });
  return lines.filter(([p, q]) => dist(p, q) > 1e-6);
}
