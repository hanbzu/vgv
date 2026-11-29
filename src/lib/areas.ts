import osmtogeojson from "osmtogeojson";
import { classifyArea } from "src/lib/classify";
import type { Piece } from "src/lib/compose";
import { projectGeometry, type Center } from "src/lib/geo";

/**
 * Classifies the OSM areas that are not streets (buildings, parks, car parks,
 * squares) into map pieces. osmtogeojson assembles closed ways and
 * multipolygon relations into GeoJSON polygons.
 */
export function areaPieces(xml: string, center: Center): Piece[] {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const pieces: Piece[] = [];
  // osmtogeojson 3 puts the OSM tags straight on `properties` (plus an `id` like "way/5")
  for (const f of osmtogeojson(doc).features) {
    const tags = (f.properties ?? {}) as Record<string, string>;
    const category = classifyArea(tags);
    if (category) for (const polygon of projectGeometry(f.geometry, center)) pieces.push({ category, polygon });
  }
  return pieces;
}
