import init, { JsStreetNetwork } from "osm2streets-js";
import type { Feature, FeatureCollection } from "geojson";
import type { Category } from "src/lib/categories";
import { classifyIntersection, classifyLane, type Tags } from "src/lib/classify";
import type { Piece } from "src/lib/compose";
import { projectGeometry, type Center } from "src/lib/geo";
import { withParking } from "src/lib/parking";

/** osm2streets import options; inferred sidewalks fill in the many streets with no sidewalk tags */
const OPTIONS = {
  debug_each_step: false,
  dual_carriageway_experiment: false,
  sidepath_zipping_experiment: false,
  inferred_sidewalks: true,
  osm2lanes: false,
};

let wasmReady: Promise<unknown> | null = null;

/**
 * Loads osm2streets from the given bytes. Needed in Node (scripts/data.ts),
 * where the module can't fetch its own .wasm file as it does in a browser.
 */
export function loadStreetsWasm(bytes: BufferSource): void {
  wasmReady = init(bytes);
}

/** Raw osm2streets output, kept so it can be downloaded and inspected */
export type StreetsOutput = {
  lanes: FeatureCollection;
  plain: FeatureCollection;
  pieces: Piece[];
  /** How many streets got parking on both sides by assumption (see parking.ts) */
  assumedParking: number;
};

/**
 * Runs osm2streets (Rust compiled to WASM) on OSM XML and classifies its
 * lane and intersection polygons into map pieces.
 */
export async function streetPieces(xml: string, center: Center): Promise<StreetsOutput> {
  wasmReady ??= init();
  await wasmReady;
  const parking = withParking(xml);
  const net = new JsStreetNetwork(parking.xml, "", OPTIONS);
  try {
    const lanes: FeatureCollection = JSON.parse(net.toLanePolygonsGeojson());
    const plain: FeatureCollection = JSON.parse(net.toGeojsonPlain());
    const tagsOf = memoTags(net);
    const pointsOf = nodeTagsByWay(xml);

    const pieces: Piece[] = [];
    const roadCategories = new Map<number, (Category | null)[]>();
    for (const f of lanes.features) {
      const p = f.properties ?? {};
      const wayId = p.osm_way_ids?.[0];
      const category = classifyLane(p.type, tagsOf(wayId), pointsOf.get(String(wayId)) ?? []);
      if (!roadCategories.has(p.road)) roadCategories.set(p.road, []);
      roadCategories.get(p.road)!.push(category);
      if (category)
        for (const polygon of projectGeometry(f.geometry, center)) pieces.push({ category, polygon, street: true });
    }

    const roadsAt = roadsByIntersection(plain.features);
    for (const f of plain.features) {
      if (f.properties?.type !== "intersection") continue;
      const cats = (roadsAt.get(f.properties.id) ?? []).flatMap((r) => roadCategories.get(r) ?? []);
      const category = classifyIntersection(cats);
      if (category)
        for (const polygon of projectGeometry(f.geometry, center)) pieces.push({ category, polygon, street: true });
    }
    return { lanes, plain, pieces, assumedParking: parking.assumed };
  } finally {
    net.free();
  }
}

/** Looks up (and caches) the OSM tags of a way through the street network */
function memoTags(net: JsStreetNetwork): (wayId: number | undefined) => Tags {
  const cache = new Map<number, Tags>();
  return (wayId) => {
    if (wayId === undefined) return {};
    if (!cache.has(wayId)) {
      try {
        cache.set(wayId, JSON.parse(net.getOsmTagsForWay(BigInt(wayId))));
      } catch {
        cache.set(wayId, {});
      }
    }
    return cache.get(wayId)!;
  };
}

/**
 * For each OSM way, the tags of its tagged points (bollards, raised
 * crossings, speed humps…), which the street taxonomy reads
 */
function nodeTagsByWay(xml: string): Map<string, Tags[]> {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const nodeTags = new Map<string, Tags>();
  for (const n of doc.querySelectorAll("node")) {
    const tags = n.querySelectorAll("tag");
    if (!tags.length) continue;
    nodeTags.set(
      n.getAttribute("id")!,
      Object.fromEntries([...tags].map((t) => [t.getAttribute("k"), t.getAttribute("v")])),
    );
  }
  const byWay = new Map<string, Tags[]>();
  for (const w of doc.querySelectorAll("way")) {
    const points = [...w.querySelectorAll("nd")].flatMap((nd): Tags[] => {
      const tags = nodeTags.get(nd.getAttribute("ref")!);
      return tags ? [tags] : [];
    });
    if (points.length) byWay.set(w.getAttribute("id")!, points);
  }
  return byWay;
}

/** For each intersection id, the ids of the roads that start or end there */
function roadsByIntersection(features: Feature[]): Map<number, number[]> {
  const map = new Map<number, number[]>();
  const add = (i: number, r: number) => map.set(i, [...(map.get(i) ?? []), r]);
  for (const f of features) {
    const p = f.properties;
    if (p?.type !== "road") continue;
    add(p.src_i, p.id);
    add(p.dst_i, p.id);
  }
  return map;
}
