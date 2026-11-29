import type { Center } from "src/lib/geo";
import SCHOOLS from "../../data/schools.json";

export type Place = Center & { id: string; name: string };

/**
 * The public primary schools of Sant Cugat del Vallès (2025/26), from the
 * Generalitat's school directory (dataset kvmv-ahh4 on
 * analisi.transparenciacatalunya.cat: públic, municipi Sant Cugat, with primària).
 * `id` is the official school code; coordinates are the directory's. The list
 * lives in data/schools.json, read by the site and by the data scripts alike.
 */
export const PLACES: Place[] = SCHOOLS;

/** The school the app opens on */
export const DEFAULT_PLACE = PLACES.find((p) => p.name === "Escola Joan Maragall")!;
