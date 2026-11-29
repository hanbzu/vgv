import type { Geometry } from "geojson";

/**
 * Geometry helpers. Two coordinate systems meet here:
 *
 *   lon/lat (degrees)  ──project()──▶  local metres, SVG-oriented
 *                                      x → east, y → south, (0,0) = centre
 *
 * At the scale of a neighbourhood (< 2 km) a flat equirectangular projection
 * is off by well under 1%, which is plenty for a colour map.
 */

export type Pair = [number, number];
export type Ring = Pair[];
export type Polygon = Ring[];
export type MultiPolygon = Polygon[];

export type Center = { lat: number; lon: number };
export type BBox = { south: number; west: number; north: number; east: number };

const METRES_PER_DEG_LAT = 110_574;

/** Metres per degree of longitude at the given latitude */
function metresPerDegLon(lat: number): number {
  return 111_320 * Math.cos((lat * Math.PI) / 180);
}

/** Converts a lon/lat pair to local metres around the centre (y grows south) */
export function project([lon, lat]: Pair, c: Center): Pair {
  return [(lon - c.lon) * metresPerDegLon(c.lat), -(lat - c.lat) * METRES_PER_DEG_LAT];
}

/** The lon/lat box that covers a square of `side` metres around the centre */
export function bboxAround(c: Center, side: number): BBox {
  const dLat = side / 2 / METRES_PER_DEG_LAT;
  const dLon = side / 2 / metresPerDegLon(c.lat);
  return { south: c.lat - dLat, west: c.lon - dLon, north: c.lat + dLat, east: c.lon + dLon };
}

/** The study square, in local metres, of `side` metres centred on (0,0) */
export function studySquare(side: number): Polygon {
  const h = side / 2;
  return [
    [
      [-h, -h],
      [h, -h],
      [h, h],
      [-h, h],
      [-h, -h],
    ],
  ];
}

/** Projects a GeoJSON (Multi)Polygon to a list of local-metre polygons; other geometries give [] */
export function projectGeometry(g: Geometry, c: Center): Polygon[] {
  const ring = (r: number[][]): Ring => r.map((p) => project([p[0], p[1]], c));
  if (g.type === "Polygon") return [g.coordinates.map(ring)];
  if (g.type === "MultiPolygon") return g.coordinates.map((poly) => poly.map(ring));
  return [];
}

/** Signed area of a ring (shoelace formula) */
function ringArea(r: Ring): number {
  let s = 0;
  for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
  return s / 2;
}

/** Area in m² of a multipolygon: outer rings minus holes */
export function multiPolygonArea(mp: MultiPolygon): number {
  let total = 0;
  for (const [outer, ...holes] of mp) {
    total += Math.abs(ringArea(outer));
    for (const h of holes) total -= Math.abs(ringArea(h));
  }
  return total;
}

/** SVG path data for a multipolygon (use with fill-rule="evenodd") */
export function toPathData(mp: MultiPolygon): string {
  const parts: string[] = [];
  for (const poly of mp)
    for (const r of poly) parts.push("M" + r.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join("L") + "Z");
  return parts.join("");
}
