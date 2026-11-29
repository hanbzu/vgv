import { useAtomValue } from "jotai";
import useSWRImmutable from "swr/immutable";
import type { Report, SchoolResult, StatsLog } from "src/lib/results";
import type { ScenarioId } from "src/lib/scenarios";
import { placeAtom } from "src/store";

/** Base URL of the precomputed files (see src/lib/results.ts) */
const BASE = import.meta.env.BASE_URL;

/** Fetches a JSON file, failing on HTTP errors */
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** A school's precomputed map for a scenario (public/results/<code>[.<scenario>].json); nothing when `id` is null */
export function useSchoolResult(id: string | null, scenario: ScenarioId = "ara") {
  const suffix = scenario === "ara" ? "" : `.${scenario}`;
  return useSWRImmutable(id ? `${BASE}results/${id}${suffix}.json` : null, getJson<SchoolResult>);
}

/** The current school's precomputed map for a scenario */
export function useColourMap(scenario: ScenarioId = "ara") {
  return useSchoolResult(useAtomValue(placeAtom).id, scenario);
}

/** Every school's indicators (public/report.json) */
export function useReport() {
  return useSWRImmutable(`${BASE}report.json`, getJson<Report>);
}

/** The monthly stats log (public/stats.json), for the ranking */
export function useStatsLog() {
  return useSWRImmutable(`${BASE}stats.json`, getJson<StatsLog>);
}

/** URL of a downloadable file next to a school's result */
export const resultFile = (id: string, suffix: string) => `${BASE}results/${id}${suffix}`;
