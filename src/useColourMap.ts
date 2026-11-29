import { useAtomValue } from "jotai";
import useSWRImmutable from "swr/immutable";
import type { Center } from "src/lib/geo";
import { buildMap, type MapResult } from "src/lib/pipeline";
import { PLACES } from "src/lib/places";
import { placeAtom } from "src/store";

/** Builds in progress or done, by place, shared by the map and the school ranking */
const builds = new Map<string, Promise<MapResult>>();

/**
 * buildMap, run once per place: the ranking and the map ask for the same
 * schools, and each build takes seconds. A failed build is forgotten so it
 * can be retried.
 */
export function buildPlace(center: Center, presetId?: string): Promise<MapResult> {
  const key = `${center.lat},${center.lon},${presetId ?? ""}`;
  let build = builds.get(key);
  if (!build) {
    build = buildMap(center, presetId).catch((e) => {
      builds.delete(key);
      throw e;
    });
    builds.set(key, build);
  }
  return build;
}

/**
 * Fetches and builds the colour map for the current place (preset schools
 * from their snapshot, see snapshot.ts). SWR keeps
 * one result per (lat, lon), so switching back to a place is instant and
 * Overpass is not asked twice for the same area. Failures are not retried
 * automatically (the public servers fail when overloaded, and retrying only
 * adds load); the UI offers a retry button instead.
 */
export function useColourMap() {
  const place = useAtomValue(placeAtom);
  const preset = PLACES.some((p) => p.id === place.id) ? place.id : undefined;
  return useSWRImmutable(
    ["colour-map", place.lat, place.lon, preset] as const,
    ([, lat, lon, id]) => buildPlace({ lat, lon }, id),
    { shouldRetryOnError: false },
  );
}
