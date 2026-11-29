import type { FeatureCollection } from "geojson";
import { areaPieces } from "src/lib/areas";
import { parseBlocks } from "src/lib/catastro";
import { bufferLines } from "src/lib/clipper";
import { compose, type Layers } from "src/lib/compose";
import { bboxAround, projectGeometry, type BBox, type Center, type MultiPolygon, type Polygon } from "src/lib/geo";
import { streetLengths, type StreetLengths } from "src/lib/indicators";
import { computeStats, type StatRow } from "src/lib/stats";
import { streetPieces } from "src/lib/streets";
import { reach, walkGraph, WALK_BUFFER, WALK_METRES } from "src/lib/walk";

/**
 * The whole pipeline, one stage per line. It is pure: it takes the raw
 * downloads as arguments and fetches nothing (scripts/data.ts does that, once
 * a month, and keeps them in data/inputs/):
 *
 *   OSM xml ──┬─▶ osm2streets ─▶ lane & intersection pieces ─┐
 *             ├─▶ osmtogeojson ─▶ building, park… pieces ────┤
 *             ├─▶ walk graph ─▶ 5-min reach ─▶ study area ───┤
 *             └─▶ street length per cars/speed level (indicators.ts, within the study area)
 *   Catastro xml ─▶ urban blocks (where private plots start) ─┴─▶ compose ─▶ layers ─▶ stats
 */
export type MapResult = {
  center: Center;
  /** The study area: ground within a 5-minute walk of the centre, in local metres */
  area: MultiPolygon;
  lanes: FeatureCollection;
  layers: Layers;
  stats: StatRow[];
  /** Street length at each cars and speed level (indicators.ts) */
  streets: StreetLengths;
  pieceCount: { streets: number; areas: number };
  /** Streets given parking on both sides by assumption (see parking.ts) */
  assumedParking: number;
  /** Number of Catastro blocks used, or why there were none */
  blocks: { count: number } | { error: string };
};

/** The raw downloads one map is built from */
export type MapInputs = {
  center: Center;
  /** OSM XML covering OSM_HALF_SIDE metres around the centre */
  osmXml: string;
  /** The Catastro's WFS answer for blocksBox(center), or why it couldn't be fetched */
  catastro: { xml: string } | { error: string };
};

/** Farthest the study area can reach from the centre, as the crow flies */
const RADIUS = WALK_METRES + WALK_BUFFER;

/** Extra metres of OSM fetched around the study area so streets crossing its edge come out whole */
const MARGIN = 120;

/** Extra metres of Catastro blocks fetched; they only matter within reach of the area */
const BLOCK_MARGIN = 30;

/** Half the side of the OSM box needed around the centre; snapshots must cover at least this */
export const OSM_HALF_SIDE = RADIUS + MARGIN;

/** The box of Catastro blocks needed around the centre */
export const blocksBox = (center: Center): BBox => bboxAround(center, 2 * RADIUS + 2 * BLOCK_MARGIN);

/** Builds the colour map for the ground within a 5-minute walk of the centre, from its raw inputs */
export async function computeMap({ center, osmXml, catastro }: MapInputs): Promise<MapResult> {
  // The cadastre is optional: without it, the map falls back to osm2streets' widths
  let blockPolys: Polygon[] = [];
  let blocks: MapResult["blocks"];
  if ("xml" in catastro) {
    const polys = parseBlocks(catastro.xml);
    blockPolys = polys.flatMap((p) => projectGeometry({ type: "Polygon", coordinates: p }, center));
    blocks = { count: polys.length };
  } else blocks = { error: catastro.error };

  const streets = await streetPieces(osmXml, center);
  const areas = areaPieces(osmXml, center);
  const area = bufferLines(reach(walkGraph(osmXml, center), [0, 0], WALK_METRES), WALK_BUFFER);
  if (!area.length) throw new Error("No hi ha cap carrer ni camí d'OSM a prop d'aquest punt.");
  const layers = compose([...streets.pieces, ...areas], area, blockPolys);
  return {
    center,
    area,
    lanes: streets.lanes,
    layers,
    stats: computeStats(layers),
    streets: streetLengths(osmXml, center, area),
    pieceCount: { streets: streets.pieces.length, areas: areas.length },
    assumedParking: streets.assumedParking,
    blocks,
  };
}
