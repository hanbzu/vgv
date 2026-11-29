import ClipperLib, { type Path, type Paths } from "clipper-lib";
import type { MultiPolygon, Pair, Polygon, Ring } from "src/lib/geo";

/**
 * Thin wrappers around Clipper. Clipper works on integers, so metres are
 * scaled to centimetres. We use Clipper (rather than a floating-point library)
 * because real OSM data, with its touching and near-touching rings, crashed or
 * crawled in the others.
 */
export const SCALE = 100;
export const { Clipper, ClipType, PolyType, PolyFillType } = ClipperLib;
export type { Paths };

/** Merges the paths and grows them outwards by the given metres */
export function grow(paths: Paths, metres: number): Paths {
  const merged = clip(ClipType.ctUnion, paths, []);
  const offset = new ClipperLib.ClipperOffset(2, 0.25 * SCALE);
  offset.AddPaths(merged, ClipperLib.JoinType.jtSquare, ClipperLib.EndType.etClosedPolygon);
  const out: Paths = [];
  offset.Execute(out, metres * SCALE);
  return out;
}

/**
 * How close (in Clipper units, centimetres) two vertices may be before one is
 * dropped. clipper-lib (the JS port) gets differences wrong on rings with
 * near-duplicate vertices: holes come out with the wrong orientation and are
 * later filled in (a park ringed by streets turned red). Native Clipper
 * doesn't; cleaning the input first makes the JS port agree with it.
 */
const CLEAN_DISTANCE = 1;

/** Runs one Clipper boolean operation with non-zero fill (overlapping subject paths merge) */
export function clip(type: ClipperLib.ClipType, subject: Paths, clipPaths: Paths): Paths {
  const c = new Clipper();
  c.AddPaths(Clipper.CleanPolygons(subject, CLEAN_DISTANCE), PolyType.ptSubject, true);
  c.AddPaths(Clipper.CleanPolygons(clipPaths, CLEAN_DISTANCE), PolyType.ptClip, true);
  const out: Paths = [];
  c.Execute(type, out, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return out;
}

/**
 * Converts a polygon in metres to Clipper paths in centimetres, with the outer
 * ring counter-clockwise and holes clockwise so that non-zero fill reads holes
 * as holes. Degenerate rings (fewer than 3 points) are dropped.
 */
export function toPaths(poly: Polygon): Paths {
  const paths: Paths = [];
  poly.forEach((ring, i) => {
    const path: Path = ring.slice(0, -1).map(([x, y]) => ({ X: Math.round(x * SCALE), Y: Math.round(y * SCALE) }));
    if (path.length < 3) return;
    if (Clipper.Orientation(path) !== (i === 0)) path.reverse();
    paths.push(path);
  });
  return paths;
}

/** Converts Clipper output (flat paths) back to nested polygons in metres */
export function toMultiPolygon(paths: Paths): MultiPolygon {
  if (!paths.length) return [];
  // A second union into a PolyTree recovers which holes belong to which outer ring.
  const c = new Clipper();
  c.AddPaths(paths, PolyType.ptSubject, true);
  const tree = new ClipperLib.PolyTree();
  c.Execute(ClipType.ctUnion, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return ClipperLib.JS.PolyTreeToExPolygons(tree).map((ex) => [toRing(ex.outer), ...ex.holes.map(toRing)]);
}

/** A closed ring in metres from a Clipper path in centimetres */
function toRing(path: Path): Ring {
  const ring: Ring = path.map((p) => [p.X / SCALE, p.Y / SCALE]);
  return [...ring, ring[0]];
}

/**
 * The area within `metres` of any of the polylines, with holes filled: a block
 * ringed by walked streets is inside the walk even if its middle is far from
 * every street.
 */
export function bufferLines(lines: Pair[][], metres: number): MultiPolygon {
  const paths: Paths = lines.map((l) => l.map(([x, y]) => ({ X: Math.round(x * SCALE), Y: Math.round(y * SCALE) })));
  const offset = new ClipperLib.ClipperOffset(2, 0.25 * SCALE);
  offset.AddPaths(paths, ClipperLib.JoinType.jtRound, ClipperLib.EndType.etOpenRound);
  const out: Paths = [];
  offset.Execute(out, metres * SCALE);
  return toMultiPolygon(out).map(([outer]) => [outer]);
}

/** Merges polygons into one multipolygon */
export function unionAll(polys: Polygon[]): MultiPolygon {
  return toMultiPolygon(clip(ClipType.ctUnion, polys.flatMap(toPaths), []));
}
