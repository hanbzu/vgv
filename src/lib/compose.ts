import { PRIORITY, type Category } from "src/lib/categories";
import { clip, ClipType, grow, toMultiPolygon, toPaths, type Paths } from "src/lib/clipper";
import type { MultiPolygon, Polygon } from "src/lib/geo";

/**
 * One classified shape, in local metres. `street` marks pieces that come from
 * osm2streets (lanes and intersections), as opposed to OSM areas.
 */
export type Piece = { category: Category; polygon: Polygon; street?: boolean };

/** Final map: for each category, the ground it holds, with no overlaps between categories */
export type Layers = Record<Category, MultiPolygon>;

/**
 * How far (m) unclaimed ground may be from both a street and a Catastro block
 * to count as street space. Wide enough to reach across a sidewalk or a narrow
 * pedestrian street; narrow enough not to swallow open fields.
 */
const STREET_REACH = 15;

/** Which category the kerb-to-block fill takes, by the street it lies along, in order */
const FILLS: [Category, (p: Piece) => boolean][] = [
  ["shared", (p) => p.category === "shared"],
  ["yellow", () => true],
];

/**
 * Turns overlapping classified pieces into a flat, non-overlapping map of the
 * study area (in metres).
 *
 *   for each category, top priority first:
 *     own   = union(its pieces) ∩ study area − ground already taken
 *     taken = taken ∪ own
 *   unclaimed = study area − taken
 *
 * With Catastro blocks (urban plots, in metres), OSM's missing street widths
 * are recovered: unclaimed ground outside the blocks and within STREET_REACH
 * of both a street and a block is the strip from kerb to plot line, so it is
 * public space: yellow, or shared along living streets. Unclaimed ground inside
 * a block is private plots, so closed (not accessible). Only the rest, outside
 * every block, stays residual (Sense dades): ground nobody has mapped.
 *
 *        block │░░ fill ░░│ road │░░ fill ░░│ block
 */
export function compose(pieces: Piece[], area: MultiPolygon, blocks: Polygon[] = []): Layers {
  const square = area.flatMap(toPaths);
  const own = {} as Record<Category, Paths>;
  let taken: Paths = [];

  for (const category of PRIORITY) {
    const mine = pieces.filter((p) => p.category === category).flatMap((p) => toPaths(p.polygon));
    let paths = mine.length ? clip(ClipType.ctIntersection, mine, square) : [];
    if (paths.length && taken.length) paths = clip(ClipType.ctDifference, paths, taken);
    own[category] = paths;
    if (paths.length) taken = clip(ClipType.ctUnion, taken, paths);
  }

  let residual = taken.length ? clip(ClipType.ctDifference, square, taken) : square;
  const blockPaths = blocks.flatMap(toPaths);
  if (blockPaths.length) {
    const nearBlocks = grow(blockPaths, STREET_REACH);
    // Living streets first, so the space around them fills as shared rather than pedestrian
    for (const [target, isSource] of FILLS) {
      const sources = pieces.filter((p) => p.street && isSource(p)).flatMap((p) => toPaths(p.polygon));
      if (!sources.length || !residual.length) continue;
      const near = clip(ClipType.ctIntersection, grow(sources, STREET_REACH), nearBlocks);
      const fill = clip(ClipType.ctDifference, clip(ClipType.ctIntersection, residual, near), blockPaths);
      if (!fill.length) continue;
      own[target] = clip(ClipType.ctUnion, own[target], fill);
      residual = clip(ClipType.ctDifference, residual, fill);
    }
    // Unclaimed ground inside a block is inside private plots (yards, gardens,
    // gaps between buildings): nobody from the street can use it
    const inBlocks = residual.length ? clip(ClipType.ctIntersection, residual, blockPaths) : [];
    if (inBlocks.length) {
      own.closed = clip(ClipType.ctUnion, own.closed, inBlocks);
      residual = clip(ClipType.ctDifference, residual, inBlocks);
    }
  }

  const layers = { residual: toMultiPolygon(residual) } as Layers;
  for (const category of PRIORITY) layers[category] = toMultiPolygon(own[category]);
  return layers;
}
