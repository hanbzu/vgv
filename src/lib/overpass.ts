import type { BBox } from "src/lib/geo";
import { hedge } from "src/lib/hedge";
import { readCached, writeCached } from "src/lib/dataCache";

/**
 * Public Overpass API servers, in order of preference. The main one is often
 * at capacity or slow, so mirrors are asked too (see fetchOsmXml).
 */
export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

/** How long one server may take before we give up on it */
const TIMEOUT_MS = 60_000;

/** How long to wait for a server before also asking the next one */
const HEDGE_DELAY_MS = 4_000;

/** Tag keys of the ways the pipeline uses (streets, buildings, land use…); scripts/osm_snapshots.py keeps the same */
const WAY_KEYS = "highway|building|building:part|landuse|leisure|amenity|natural|railway|area:highway|place|parking";

/** Tag keys of the multipolygons the pipeline uses */
const REL_KEYS = "building|landuse|leisure|amenity|natural|place";

/**
 * Overpass QL for the ways and multipolygons the pipeline uses, plus their
 * nodes, without edit metadata. Other relations are skipped: admin boundaries
 * and route relations would drag in megabytes of geometry from far away.
 */
export function overpassQuery(b: BBox): string {
  const box = [b.south, b.west, b.north, b.east].map((n) => n.toFixed(6)).join(",");
  return (
    `[out:xml][timeout:60][bbox:${box}];` +
    `(way[~"^(${WAY_KEYS})$"~"."];rel[type=multipolygon][~"^(${REL_KEYS})$"~"."];);(._;>;);out body qt;`
  );
}

/**
 * Downloads OSM XML for the box, or takes it from the one-day cache. Servers
 * are hedged: the main one starts first, and a mirror joins every few seconds
 * until one answers.
 */
export async function fetchOsmXml(b: BBox): Promise<string> {
  const body = overpassQuery(b);
  const cached = await readCached(body);
  if (cached) return cached;
  const tasks = OVERPASS_ENDPOINTS.map((url) => async (signal: AbortSignal) => {
    try {
      const res = await fetch(url, {
        method: "POST",
        body: new URLSearchParams({ data: body }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
      });
      const text = await res.text();
      if (res.ok && text.includes("<osm")) return text;
      throw new Error(`HTTP ${res.status}`);
    } catch (e) {
      throw new Error(`${url}: ${(e as Error).message}`, { cause: e });
    }
  });
  let xml: string;
  try {
    xml = await hedge(tasks, HEDGE_DELAY_MS);
  } catch (e) {
    throw new Error("Cap servidor Overpass ha respost.\n" + (e as Error).message, { cause: e });
  }
  await writeCached(body, xml);
  return xml;
}
