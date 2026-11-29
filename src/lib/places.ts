import type { Center } from "src/lib/geo";
import SCHOOLS from "../../data/schools.json";

export type Place = Center & { id: string; name: string };

/**
 * The public primary and secondary schools of Sant Cugat del Vallès (2025/26),
 * not the CAR's institute, from the Generalitat's school directory (dataset
 * kvmv-ahh4 on analisi.transparenciacatalunya.cat).
 * `id` is the official school code; coordinates are the directory's. The list
 * lives in data/schools.json, read by the site and by the data scripts alike.
 */
export const PLACES: Place[] = SCHOOLS;

/** The school the app opens on */
export const DEFAULT_PLACE = PLACES.find((p) => p.name === "Escola Joan Maragall")!;

/** Shortens a school name for the chart: "Escola La Floresta (La Floresta)" → "La Floresta", "Institut Arnau Cadell" → "Ins Arnau Cadell" */
export const shortName = (name: string) =>
  name
    .replace(/^Escola /, "")
    .replace(/^Institut (?!Escola)/, "Ins ")
    .replace(/ \(.*\)$/, "");
