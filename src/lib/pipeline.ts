import type { FeatureCollection } from "geojson";
import { areaPieces } from "src/lib/areas";
import { fetchBlocks } from "src/lib/catastro";
import { bufferLines } from "src/lib/clipper";
import { compose, type Layers } from "src/lib/compose";
import { bboxAround, projectGeometry, type Center, type MultiPolygon, type Polygon } from "src/lib/geo";
import { fetchOsmXml } from "src/lib/overpass";
import { fetchSnapshot } from "src/lib/snapshot";
import { computeStats, type StatRow } from "src/lib/stats";
import { streetPieces } from "src/lib/streets";
import { reach, walkGraph, WALK_METRES } from "src/lib/walk";

/**
 * The whole pipeline, one stage per line:
 *
 *   Overpass ──xml──┬─▶ osm2streets ─▶ lane & intersection pieces ─┐
 *                   ├─▶ osmtogeojson ─▶ building, park… pieces ────┤
 *                   └─▶ walk graph ─▶ 5-min reach ─▶ study area ───┤
 *   Catastro ─────────▶ urban blocks (where private plots start) ──┴─▶ compose ─▶ layers ─▶ stats
 *
 * Every intermediate result is returned so the UI can offer it for download.
 */
export type MapResult = {
  center: Center;
  /** The study area: ground within a 5-minute walk of the centre, in local metres */
  area: MultiPolygon;
  xml: string;
  /** Where the OSM data came from: a dated snapshot, or Overpass just now */
  osm: { snapshot: string } | { live: true };
  lanes: FeatureCollection;
  layers: Layers;
  stats: StatRow[];
  pieceCount: { streets: number; areas: number };
  /** Streets given parking on both sides by assumption (see parking.ts) */
  assumedParking: number;
  /** Number of Catastro blocks used, or the error if the cadastre could not be reached */
  blocks: { count: number } | { error: string };
};

/**
 * Metres either side of every walked street that count as reached: the
 * street's own width, its sidewalks and the facades along it.
 */
export const WALK_BUFFER = 25;

/** Farthest the study area can reach from the centre, as the crow flies */
const RADIUS = WALK_METRES + WALK_BUFFER;

/** Extra metres fetched around the study area so streets crossing its edge come out whole */
const MARGIN = 120;

/** Extra metres of Catastro blocks fetched; they only matter within reach of the area */
const BLOCK_MARGIN = 30;

/** Half the side of the OSM box fetched around the centre; snapshots must cover at least this */
export const OSM_HALF_SIDE = RADIUS + MARGIN;

/**
 * Builds the colour map for the ground within a 5-minute walk of the centre.
 * With `snapshotId` (a preset school), OSM data comes from its snapshot when
 * there is one, and from Overpass otherwise.
 */
export async function buildMap(center: Center, snapshotId?: string): Promise<MapResult> {
  const side = 2 * RADIUS;
  // The cadastre is optional: if it fails, the map falls back to OSM widths.
  const blocksPromise = fetchBlocks(bboxAround(center, side + 2 * BLOCK_MARGIN)).then(
    (polys) => ({ ok: true as const, polys }),
    (e: Error) => ({ ok: false as const, error: e.message }),
  );
  const snapshot = snapshotId ? await fetchSnapshot(snapshotId, OSM_HALF_SIDE) : null;
  const xml = snapshot ? snapshot.xml : await fetchOsmXml(bboxAround(center, 2 * OSM_HALF_SIDE));
  const streets = await streetPieces(xml, center);
  const areas = areaPieces(xml, center);
  const blocks = await blocksPromise;
  const blockPolys: Polygon[] = blocks.ok
    ? blocks.polys.flatMap((p) => projectGeometry({ type: "Polygon", coordinates: p }, center))
    : [];
  const area = bufferLines(reach(walkGraph(xml, center), [0, 0], WALK_METRES), WALK_BUFFER);
  if (!area.length) throw new Error("No hi ha cap carrer ni camí d'OSM a prop d'aquest punt.");
  const layers = compose([...streets.pieces, ...areas], area, blockPolys);
  return {
    center,
    area,
    xml,
    osm: snapshot ? { snapshot: snapshot.meta.timestamp } : { live: true },
    lanes: streets.lanes,
    layers,
    stats: computeStats(layers),
    pieceCount: { streets: streets.pieces.length, areas: areas.length },
    assumedParking: streets.assumedParking,
    blocks: blocks.ok ? { count: blocks.polys.length } : { error: blocks.error },
  };
}
