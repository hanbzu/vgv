import type { Center } from "src/lib/geo";

export type Place = Center & { id: string; name: string };

/**
 * The public primary schools of Sant Cugat del Vallès (2025/26), from the
 * Generalitat's school directory (dataset kvmv-ahh4 on
 * analisi.transparenciacatalunya.cat: públic, municipi Sant Cugat, with primària).
 * `id` is the official school code; coordinates are the directory's.
 */
export const PLACES: Place[] = [
  { id: "08064118", name: "Escola Ciutat d'Alba", lat: 41.47143, lon: 2.067926 },
  { id: "08041234", name: "Escola Collserola", lat: 41.47799, lon: 2.089333 },
  { id: "08059871", name: "Escola Gerbert d'Orlhac", lat: 41.4818, lon: 2.08532 },
  { id: "08026087", name: "Escola Jaume Ferran i Clua (Valldoreix)", lat: 41.45377, lon: 2.041636 },
  { id: "08038260", name: "Escola Joan Maragall", lat: 41.474, lon: 2.079293 },
  { id: "08025824", name: "Escola La Floresta (La Floresta)", lat: 41.44949, lon: 2.064619 },
  { id: "08075268", name: "Escola La Mirada", lat: 41.48112, lon: 2.067983 },
  { id: "08062641", name: "Escola L'Olivera", lat: 41.4818, lon: 2.067515 },
  { id: "08025927", name: "Escola Pi d'en Xandri", lat: 41.46609, lon: 2.088435 },
  { id: "08026026", name: "Escola Pins del Vallès", lat: 41.4811, lon: 2.076358 },
  { id: "08061178", name: "Escola Turó de Can Mates", lat: 41.47357, lon: 2.061747 },
  { id: "08077058", name: "Institut Escola Catalunya", lat: 41.4686, lon: 2.048207 },
];

/** The place the app opens on */
export const DEFAULT_PLACE = PLACES.find((p) => p.name === "Escola Joan Maragall")!;

/** Parses "41.47, 2.07" (as copied from a map) into a centre, or null if it isn't valid */
export function parseLatLon(text: string): Center | null {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}
