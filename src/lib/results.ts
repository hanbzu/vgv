import type { Category } from "src/lib/categories";
import type { Layers } from "src/lib/compose";
import type { MultiPolygon } from "src/lib/geo";
import type { Indicators, StreetLengths } from "src/lib/indicators";
import type { MapResult } from "src/lib/pipeline";
import type { ChangeStatus, ScenarioId } from "src/lib/scenarios";

/**
 * What the site reads: everything is computed beforehand by scripts/data.ts,
 * from the inputs kept in data/inputs/<YYYY-MM>/.
 *
 *   data/stats.json                  the monthly log, committed: m² per colour, per school and month
 *   public/stats.json                a copy, for the ranking
 *   public/report.json               every school's indicators: first month, latest, scenarios
 *   public/results/<code>.json       one school's current map (the latest month)
 *   public/results/<code>.compromis.json, <code>.demanem.json   the same with data/canvis.json applied (scenarios.ts)
 *   public/results/<code>.lanes.geojson, <code>.osm.gz   its osm2streets lanes and raw OSM, for download
 */

/** One school's current map, as the site loads it */
export type SchoolResult = Omit<MapResult, "lanes" | "center"> & {
  id: string;
  name: string;
  /** The month of the inputs, YYYY-MM */
  month: string;
  /** Date of the OSM data (YYYY-MM-DD) and of the Catastro download */
  osmDate: string;
  catastroDate: string;
  taxonomyVersion: number;
  scenario: ScenarioId;
  /** The school's commitments and requests (data/canvis.json), checked against today's OSM */
  changes: ChangeStatus[];
};

/** One school in one month of the log */
export type LogEntry = {
  taxonomyVersion: number;
  m2: Partial<Record<Category, number>>;
  /** Missing in rows computed before taxonomy v3 */
  streets?: StreetLengths;
};

/** One school in the report: its indicators at the start of the log, today and in each scenario */
export type ReportSchool = {
  id: string;
  name: string;
  start?: Indicators;
  scenarios: Partial<Record<ScenarioId, Indicators>>;
  changes: ChangeStatus[];
};

/** public/report.json: what the report page and the progress bars read */
export type Report = { month: string; startMonth: string; schools: ReportSchool[] };

/** The monthly stats log */
export type StatsLog = {
  months: Record<string, { osmDate: string; schools: Record<string, LogEntry> }>;
};

/**
 * The schools of a month that need computing: those missing from the log, or
 * computed with another taxonomy version (all of them when `force`).
 */
export function needsComputing(log: StatsLog, month: string, ids: string[], version: number, force = false): string[] {
  const done = log.months[month]?.schools ?? {};
  return ids.filter((id) => force || done[id]?.taxonomyVersion !== version);
}

/** Coordinates rounded to decimetres, which is plenty for a map and keeps the files small */
export function roundMultiPolygon(mp: MultiPolygon): MultiPolygon {
  return mp.map((poly) => poly.map((ring) => ring.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10])));
}

/** Every layer with its coordinates rounded */
export function roundLayers(layers: Layers): Layers {
  return Object.fromEntries(Object.entries(layers).map(([k, mp]) => [k, roundMultiPolygon(mp ?? [])])) as Layers;
}
