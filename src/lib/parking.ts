import type { Tags } from "src/lib/classify";

/**
 * On-street parking. In Sant Cugat OSM almost never says whether a street has
 * parking, so osm2streets draws no parking lanes and car space comes out
 * short. This module rewrites the OSM tags before osm2streets reads them:
 *
 * - assume parallel parking on both sides of ordinary town streets that say
 *   nothing about parking (stated in the map's small print)
 * - translate the newer `parking:<side>=*` scheme into the older
 *   `parking:lane:<side>=*` one, the only one this osm2streets build reads
 */

/** Street types where parking on both sides is the norm in a Catalan town */
const ASSUME_ON = new Set(["residential", "unclassified", "tertiary", "secondary"]);

const SIDES = ["both", "left", "right"] as const;

/** New-scheme parking values that mean there is a parking lane in the street */
const PARKED = new Set(["lane", "street_side", "on_kerb", "half_on_kerb", "shoulder"]);

/** Tags to add to one way so osm2streets draws its parking lanes ({} if none) */
export function parkingTags(tags: Tags): Record<string, string> {
  if (Object.keys(tags).some((k) => k.startsWith("parking:lane:"))) return {};

  const translated: Record<string, string> = {};
  for (const side of SIDES) {
    const v = tags[`parking:${side}`];
    if (!v) continue;
    const orientation = tags[`parking:${side}:orientation`];
    translated[`parking:lane:${side}`] = PARKED.has(v) ? (orientation ?? "parallel") : "no";
  }
  if (Object.keys(translated).length) return translated;

  const ordinary =
    ASSUME_ON.has(tags.highway ?? "") &&
    tags.junction !== "roundabout" &&
    !(tags.tunnel && tags.tunnel !== "no") &&
    !(tags.bridge && tags.bridge !== "no");
  return ordinary ? { "parking:lane:both": "parallel" } : {};
}

/**
 * Applies parkingTags to every way in OSM XML. Returns the new XML and how
 * many ways got assumed (not translated) parking, for the UI to report.
 */
export function withParking(xml: string): { xml: string; assumed: number } {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  let assumed = 0;
  for (const way of Array.from(doc.getElementsByTagName("way"))) {
    const tags: Tags = {};
    for (const t of Array.from(way.getElementsByTagName("tag"))) tags[t.getAttribute("k")!] = t.getAttribute("v")!;
    const extra = parkingTags(tags);
    const keys = Object.keys(extra);
    if (keys.length === 0) continue;
    if (!keys.some((k) => tags[k.replace("parking:lane:", "parking:")])) assumed++;
    for (const k of keys) {
      const tag = doc.createElement("tag");
      tag.setAttribute("k", k);
      tag.setAttribute("v", extra[k]);
      way.appendChild(tag);
    }
  }
  return { xml: new XMLSerializer().serializeToString(doc), assumed };
}
