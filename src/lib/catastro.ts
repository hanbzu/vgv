import { readCached, writeCached } from "src/lib/dataCache";
import type { BBox, Polygon, Ring } from "src/lib/geo";

/**
 * Urban blocks (illes, "manzanas") from the Spanish cadastre's INSPIRE WFS.
 * OSM draws most streets as centre lines; a block's outline is where private
 * plots start, so the space between blocks is the real street, wall to wall.
 *
 * We ask for CadastralZoning rather than CadastralParcel: one outline per block
 * instead of one per plot is ~10× faster (2.5 s vs 22 s for 740 m).
 * Covers Spain except the Basque Country and Navarre, which keep their own cadastres.
 */
const WFS = "https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx";
const GML = "http://www.opengis.net/gml/3.2";

/** WFS GetFeature URL for the blocks in the box (EPSG:4326 takes lat,lon order) */
export function catastroUrl(b: BBox): string {
  const box = [b.south, b.west, b.north, b.east].map((n) => n.toFixed(6)).join(",");
  const params = new URLSearchParams({
    service: "WFS",
    version: "2.0.0",
    request: "GetFeature",
    typeNames: "CP:CadastralZoning",
    srsName: "EPSG::4326",
    bbox: `${box},EPSG::4326`,
  });
  return `${WFS}?${params}`;
}

/**
 * Block outlines from a WFS answer, as lon/lat polygons. Rural zonings
 * ("POLIGONO") are skipped: they are large areas that include the roads.
 */
export function parseBlocks(xml: string): Polygon[] {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const polygons: Polygon[] = [];
  for (const zoning of Array.from(doc.getElementsByTagNameNS("*", "CadastralZoning"))) {
    const level = zoning.getElementsByTagNameNS("*", "LocalisedCharacterString")[0]?.textContent?.trim();
    if (level !== "MANZANA") continue;
    for (const patch of Array.from(zoning.getElementsByTagNameNS(GML, "PolygonPatch"))) {
      const rings = ["exterior", "interior"].flatMap((tag) =>
        Array.from(patch.getElementsByTagNameNS(GML, tag)).map((el) =>
          toRing(el.getElementsByTagNameNS(GML, "posList")[0]?.textContent ?? ""),
        ),
      );
      if (rings[0]?.length >= 4) polygons.push(rings);
    }
  }
  return polygons;
}

/** "lat lon lat lon …" → [[lon, lat], …] */
function toRing(posList: string): Ring {
  const n = posList.trim().split(/\s+/).map(Number);
  const ring: Ring = [];
  for (let i = 0; i + 1 < n.length; i += 2) ring.push([n[i + 1], n[i]]);
  return ring;
}

/** Downloads (or takes from the one-day cache) the blocks in the box */
export async function fetchBlocks(b: BBox): Promise<Polygon[]> {
  const url = catastroUrl(b);
  let xml = await readCached(url);
  if (!xml) {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    xml = await res.text();
    if (!res.ok || !xml.includes("FeatureCollection")) throw new Error(`Cadastre: HTTP ${res.status}`);
    await writeCached(url, xml);
  }
  return parseBlocks(xml);
}
