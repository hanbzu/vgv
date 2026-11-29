/**
 * The data side of VGV: downloads the monthly inputs and computes everything
 * the site shows. Run through `pnpm data <command>` (Vite bundles this file
 * for Node first, so it can use the same src/lib code as the site).
 *
 *   pnpm data fetch-catastro <YYYY-MM>   Catastro blocks for every school → data/inputs/<month>/
 *   pnpm data compute [--all]            data/inputs/ → data/stats.json + public/stats.json + public/results/
 *
 * The OSM half of a month's inputs comes from scripts/osm_snapshots.py.
 *
 *   data/schools.json ──┐
 *   data/inputs/<month>/<code>.osm.gz ───────────┐
 *   data/inputs/<month>/<code>.catastro.xml.gz ──┴─▶ computeMap ─┬─▶ data/stats.json (every month: the log)
 *                                                                └─▶ public/results/ (latest month: the maps)
 *
 * `compute` is incremental: a month already in the log with the current
 * TAXONOMY_VERSION is skipped, except the latest, whose maps the site needs.
 * `--all` recomputes every month.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { JSDOM } from "jsdom";
import { fetchBlocksXml } from "src/lib/catastro";
import { blocksBox, computeMap, OSM_HALF_SIDE } from "src/lib/pipeline";
import { needsComputing, roundLayers, roundMultiPolygon, type SchoolResult, type StatsLog } from "src/lib/results";
import { loadStreetsWasm } from "src/lib/streets";
import { TAXONOMY_VERSION } from "src/lib/taxonomy";
import type { Place } from "src/lib/places";

const DATA = "data";
const INPUTS = join(DATA, "inputs");
const LOG = join(DATA, "stats.json");
const PUBLIC = "public";
const RESULTS = join(PUBLIC, "results");

/** Reads a JSON file */
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

/** Writes a JSON file, pretty when it is meant to be read in git diffs */
function writeJson(path: string, value: unknown, pretty = false): void {
  writeFileSync(path, JSON.stringify(value, null, pretty ? 2 : undefined) + "\n");
}

/** The schools, from data/schools.json */
const schools = (): Place[] => readJson<Place[]>(join(DATA, "schools.json"));

/** Downloads the Catastro blocks around every school for a month's inputs */
async function fetchCatastro(month: string): Promise<void> {
  const dir = join(INPUTS, month);
  mkdirSync(dir, { recursive: true });
  const errors: Record<string, string> = {};
  for (const s of schools()) {
    try {
      const xml = await fetchBlocksXml(blocksBox(s));
      writeFileSync(join(dir, `${s.id}.catastro.xml.gz`), gzipSync(xml));
      console.log(`${s.id} ${s.name}: ${(xml.length / 1e6).toFixed(2)} MB`);
    } catch (e) {
      errors[s.id] = (e as Error).message;
      console.log(`${s.id} ${s.name}: ${errors[s.id]}`);
    }
  }
  writeJson(join(dir, "catastro.json"), { fetchedAt: new Date().toISOString(), errors }, true);
}

/** The browser bits src/lib needs: XML parsing and writing, and osm2streets' WASM */
function setUpNode(): void {
  const { window } = new JSDOM();
  globalThis.DOMParser = window.DOMParser;
  globalThis.XMLSerializer = window.XMLSerializer;
  const require = createRequire(import.meta.url);
  loadStreetsWasm(readFileSync(require.resolve("osm2streets-js/osm2streets_js_bg.wasm")));
}

/** Computes the log for every month that needs it, and the latest month's maps */
async function compute(all: boolean): Promise<void> {
  setUpNode();
  const months = readdirSync(INPUTS)
    .filter((m) => /^\d{4}-\d{2}$/.test(m))
    .sort();
  if (!months.length) throw new Error(`No months in ${INPUTS}`);
  const latest = months.at(-1)!;
  const log: StatsLog = existsSync(LOG) ? readJson<StatsLog>(LOG) : { months: {} };
  const list = schools();
  mkdirSync(RESULTS, { recursive: true });

  for (const month of months) {
    const dir = join(INPUTS, month);
    const osm = readJson<{ timestamp: string; halfSide: number }>(join(dir, "osm.json"));
    if (osm.halfSide < OSM_HALF_SIDE)
      throw new Error(`${month}: OSM boxes of ${osm.halfSide} m, ${OSM_HALF_SIDE} needed`);
    const catastroPath = join(dir, "catastro.json");
    const catastro = existsSync(catastroPath)
      ? readJson<{ fetchedAt: string; errors: Record<string, string> }>(catastroPath)
      : { fetchedAt: "", errors: {} };
    const ids = needsComputing(
      log,
      month,
      list.map((s) => s.id),
      TAXONOMY_VERSION,
      all || month === latest,
    );
    if (!ids.length) continue;
    const entry = (log.months[month] ??= { osmDate: osm.timestamp.slice(0, 10), schools: {} });

    for (const s of list.filter((x) => ids.includes(x.id))) {
      const osmFile = join(dir, `${s.id}.osm.gz`);
      if (!existsSync(osmFile)) continue;
      const blocksFile = join(dir, `${s.id}.catastro.xml.gz`);
      const result = await computeMap({
        center: s,
        osmXml: gunzipSync(readFileSync(osmFile)).toString("utf8"),
        catastro: existsSync(blocksFile)
          ? { xml: gunzipSync(readFileSync(blocksFile)).toString("utf8") }
          : { error: catastro.errors[s.id] ?? "no s'ha descarregat" },
      });
      entry.schools[s.id] = {
        taxonomyVersion: TAXONOMY_VERSION,
        m2: Object.fromEntries(result.stats.map((r) => [r.category, Math.round(r.m2)])),
      };
      console.log(`${month} ${s.name}`);

      if (month !== latest) continue;
      const { lanes, center: _center, ...rest } = result;
      const out: SchoolResult = {
        ...rest,
        area: roundMultiPolygon(rest.area),
        layers: roundLayers(rest.layers),
        id: s.id,
        name: s.name,
        month,
        osmDate: entry.osmDate,
        catastroDate: catastro.fetchedAt.slice(0, 10),
        taxonomyVersion: TAXONOMY_VERSION,
      };
      writeJson(join(RESULTS, `${s.id}.json`), out);
      writeJson(join(RESULTS, `${s.id}.lanes.geojson`), lanes);
      copyFileSync(osmFile, join(RESULTS, `${s.id}.osm.gz`));
    }
  }
  writeJson(LOG, log, true);
  writeJson(join(PUBLIC, "stats.json"), log);
}

const [command, arg] = process.argv.slice(2);
if (command === "fetch-catastro" && arg) await fetchCatastro(arg);
else if (command === "compute") await compute(arg === "--all");
else {
  console.error("Usage: pnpm data fetch-catastro <YYYY-MM> | pnpm data compute [--all]");
  process.exit(1);
}
