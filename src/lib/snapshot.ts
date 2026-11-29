/**
 * OSM snapshots for the preset schools, cut from a Geofabrik extract by
 * `scripts/osm_snapshots.py` and served as static files:
 *
 *   public/osm/meta.json            { source, timestamp, halfSide, places: { code → bytes } }
 *   public/osm/<school code>.osm.gz
 *
 * They make the preset schools load without the public Overpass servers,
 * which are often overloaded. Typed coordinates still use Overpass.
 */

export type SnapshotMeta = { source: string; timestamp: string; halfSide: number; places: Record<string, number> };

const BASE = `${import.meta.env.BASE_URL}osm/`;

/** Reads meta.json, or null when there are no snapshots */
async function readMeta(): Promise<SnapshotMeta | null> {
  try {
    const res = await fetch(`${BASE}meta.json`);
    return res.ok ? ((await res.json()) as SnapshotMeta) : null;
  } catch {
    return null;
  }
}

/** Text of a possibly gzipped body (some servers already decompress .gz files, others don't) */
async function gunzipText(bytes: ArrayBuffer): Promise<string> {
  const head = new Uint8Array(bytes, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return new TextDecoder().decode(bytes);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).text();
}

/**
 * The snapshot for a school, if there is one covering at least `halfSide`
 * metres around it; null otherwise (the caller then asks Overpass).
 */
export async function fetchSnapshot(id: string, halfSide: number): Promise<{ xml: string; meta: SnapshotMeta } | null> {
  const meta = await readMeta();
  if (!meta || !(id in meta.places) || meta.halfSide < halfSide) return null;
  const res = await fetch(`${BASE}${id}.osm.gz`);
  if (!res.ok) return null;
  const xml = await gunzipText(await res.arrayBuffer());
  return xml.includes("<osm") ? { xml, meta } : null;
}
