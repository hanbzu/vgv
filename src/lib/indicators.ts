import type { Category } from "src/lib/categories";
import type { Tags } from "src/lib/classify";
import { project, type MultiPolygon, type Pair, type Center } from "src/lib/geo";
import { carLevel, speedLevel, type CarLevel, type SpeedLevel } from "src/lib/taxonomy";

/**
 * # Progress indicators
 *
 * What the report follows for each school, for the Revolta Escolar's goals:
 *
 *   Pocs cotxes   share of street length where only residents or nobody drives (C0, C1)
 *   Trànsit lent  share of street length where the street itself slows cars (V0, V1)
 *   Persones      hectares of public space for people: yellow, green and half the shared
 *
 * The first two are measured on street centre lines within the study area, so
 * a long avenue weighs more than a short alley; the third on the colour map.
 */

/** Street types the cars and speed axes are measured on (not footways, paths or service roads) */
const STREETS = new Set([
  "primary",
  "primary_link",
  "secondary",
  "secondary_link",
  "tertiary",
  "tertiary_link",
  "unclassified",
  "residential",
  "living_street",
  "pedestrian",
]);

/** Metres of street centre line at each level of the two axes */
export type StreetLengths = Record<CarLevel | SpeedLevel, number>;

/** Metres between the points where street lines are sampled against the study area */
const STEP = 2;

/** Whether a point is inside a multipolygon (even-odd over every ring, so holes count) */
function inside([x, y]: Pair, mp: MultiPolygon): boolean {
  let odd = false;
  for (const poly of mp)
    for (const r of poly)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i];
        const [xj, yj] = r[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
      }
  return odd;
}

/** Metres of a line inside the area, measured in STEP-metre pieces */
function lengthInside(line: Pair[], area: MultiPolygon): number {
  let m = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(len / STEP));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      if (inside([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], area)) m += len / n;
    }
  }
  return m;
}

/** Street length at each cars and speed level, within the study area */
export function streetLengths(xml: string, center: Center, area: MultiPolygon): StreetLengths {
  const out: StreetLengths = { C0: 0, C1: 0, C2: 0, C3: 0, V0: 0, V1: 0, V2: 0 };
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const tagsOf = (el: Element): Tags =>
    Object.fromEntries(
      Array.from(el.getElementsByTagName("tag")).map((t) => [t.getAttribute("k")!, t.getAttribute("v")!]),
    );
  const nodes = new Map<string, { at: Pair; tags: Tags }>();
  for (const n of Array.from(doc.getElementsByTagName("node")))
    nodes.set(n.getAttribute("id")!, {
      at: project([Number(n.getAttribute("lon")), Number(n.getAttribute("lat"))], center),
      tags: tagsOf(n),
    });

  // Cheap first test: skip ways with no point near the area's bounding box
  const pts = area.flat(2);
  const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];

  for (const w of Array.from(doc.getElementsByTagName("way"))) {
    const tags = tagsOf(w);
    if (!STREETS.has(tags.highway ?? "") || (tags.tunnel && tags.tunnel !== "no")) continue;
    const points = Array.from(w.getElementsByTagName("nd")).flatMap((nd) => {
      const n = nodes.get(nd.getAttribute("ref")!);
      return n ? [n] : [];
    });
    const line = points.map((p) => p.at);
    if (!line.some(([x, y]) => x >= x0 - STEP && x <= x1 + STEP && y >= y0 - STEP && y <= y1 + STEP)) continue;
    const m = lengthInside(line, area);
    if (!m) continue;
    const street = { tags, nodes: points.map((p) => p.tags).filter((t) => Object.keys(t).length) };
    out[carLevel(street)] += m;
    out[speedLevel(street)] += m;
  }
  for (const k of Object.keys(out) as (keyof StreetLengths)[]) out[k] = Math.round(out[k]);
  return out;
}

/** The three numbers the report follows, as shares (0–1) and hectares */
export type Indicators = {
  /** Share of street length with few cars (C0, C1) */
  fewCars: number;
  /** Share of street length where cars are slowed (V0, V1) */
  slow: number;
  /** Hectares of public space for people */
  peopleHa: number;
  /** The same, as a share of all public space */
  peopleShare: number;
};

/** The indicators from a map's m² per colour and street lengths */
export function indicators(m2: Partial<Record<Category, number>>, s: StreetLengths): Indicators {
  const streets = s.C0 + s.C1 + s.C2 + s.C3 || 1;
  const at = (c: Category) => m2[c] ?? 0;
  const people = at("yellow") + at("green") + at("shared") / 2;
  const publicSpace = at("red") + at("shared") + at("yellow") + at("green") || 1;
  return {
    fewCars: (s.C0 + s.C1) / streets,
    slow: (s.V0 + s.V1) / streets,
    peopleHa: people / 1e4,
    peopleShare: people / publicSpace,
  };
}
