import type { Category } from "src/lib/categories";
import { carriagewayColour } from "src/lib/taxonomy";

/**
 * # Who is the ground given to?
 *
 * This file is the one place that decides the colour of every piece of the
 * map. Each piece reaches us either as an osm2streets *lane* (part of a
 * street, see streets.ts) or as an OSM *area* (a building, a park, a square,
 * see areas.ts), always with the OSM tags it came from.
 *
 * The question asked of each piece is not "what is it?" but "who gets to use
 * it?":
 *
 *   red        cars: carriageways, parking lanes, car parks
 *   shared     cars and people on equal terms: streets open to all cars
 *              whose design keeps them at walking pace
 *   yellow     people: sidewalks, pedestrian streets, residents-only streets,
 *              squares, playgrounds, bike lanes
 *   green      plants: parks, gardens, grass, woods, fields
 *   gray       buildings and other structures, including railways on the surface
 *   (null)     says nothing about who uses the ground; whatever is left
 *              unclaimed at the end becomes `residual` (Privat, see compose.ts)
 *
 * When two pieces overlap, PRIORITY in categories.ts decides which one keeps
 * the ground. Here every piece is judged on its own.
 */

export type Tags = Record<string, string | undefined>;

// ## Below ground
//
// Tunnels and underground car parks take no ground from anyone on the
// surface, so they are left out entirely, whatever they are.

/** True when the OSM feature sits below ground (tunnels, underground parking) */
export function isUnderground(tags: Tags): boolean {
  if (tags.tunnel && tags.tunnel !== "no") return true;
  if (tags.location === "underground") return true;
  return Number(tags.layer ?? 0) < 0;
}

// ## Streets
//
// Who a street's carriageway belongs to is decided by the street taxonomy
// in taxonomy.ts: how many cars can be there (C0–C3) and how fast they can
// actually go (V0–V2), with the colour looked up from the pair. That is
// where living streets, pedestrian streets and residents-only streets are
// told apart.
//
// Here we only decide which lanes are carriageway. osm2streets cuts each
// street into lanes and names each lane's type:
//
// - car lanes (driving, parking, bus…) are carriageway
// - on pedestrian and living streets, every lane but the sidewalks is
//   carriageway, since the whole street is one surface
// - sidewalks, footways and bike lanes are always people's: bike lanes are
//   not car space, and they are what a child on a bike uses

/** Lane types that are carriageway on any street */
const CAR_LANES = new Set([
  "Driving",
  "Parking",
  "Bus",
  "Shoulder", // the hard shoulder, where cars stop
  "SharedLeftTurn",
  "Construction",
  "Buffer", // painted strips between car lanes
]);

/** Lane types that are people's space on any street */
const PEOPLE_LANES = new Set([
  "Sidewalk",
  "Footway",
  "SharedUse", // shared foot and cycle path
  "Biking",
]);

/** Streets that are a single surface: everything but their sidewalks is carriageway */
const SINGLE_SURFACE = new Set(["pedestrian", "living_street"]);

/**
 * Category of one osm2streets lane, from its lane type, the tags of the OSM
 * way it came from and the tags of the points along that way
 */
export function classifyLane(laneType: string, wayTags: Tags, nodes: readonly Tags[] = []): Category | null {
  if (isUnderground(wayTags)) return null;
  // Tram and train tracks running along a street: structures, like buildings
  if (laneType === "LightRail") return "gray";
  if (PEOPLE_LANES.has(laneType)) return "yellow";
  // Carriageway: the taxonomy decides
  if (CAR_LANES.has(laneType) || SINGLE_SURFACE.has(wayTags.highway ?? ""))
    return carriagewayColour({ tags: wayTags, nodes });
  return null;
}

// ## Intersections
//
// osm2streets also draws the square of ground where streets cross. It takes
// the category of the lanes that meet there, with cars first: a crossing
// where any car lane arrives is car space, since cars drive across all of it.

/** Which category an intersection takes when lanes of several categories meet, first match wins */
const INTERSECTION_ORDER = ["red", "shared", "gray", "yellow"] as const;

/** Category of an osm2streets intersection, from the categories of the lanes that meet there */
export function classifyIntersection(laneCategories: Iterable<Category | null>): Category | null {
  const seen = new Set(laneCategories);
  for (const c of INTERSECTION_ORDER) if (seen.has(c)) return c;
  return null;
}

// ## Areas
//
// Everything that isn't a street lane: closed ways and multipolygons. The
// rules below are checked in order, and the first one that matches decides.
// The order matters where an area carries several tags: a building in a
// park is a building, a car park drawn as `area:highway` is car space.
//
// Areas that say nothing about who uses the ground (`landuse=residential`,
// `amenity=school` on the whole school plot) return null, so they don't
// claim ground that their buildings, yards and gardens already claim.

/** Paths and squares people walk or cycle on, as `highway=*` or `area:highway=*` */
const PEOPLE_HIGHWAY = new Set(["pedestrian", "footway", "path", "steps", "cycleway"]);

/** Places people use: play, sport, school yards */
const PEOPLE_LEISURE = new Set(["playground", "pitch", "schoolyard", "track", "sports_centre"]);

/** Green as `leisure=*` */
const GREEN_LEISURE = new Set(["park", "garden", "nature_reserve", "dog_park"]);

/** Green as `landuse=*`: anything that grows, farmed or not */
const GREEN_LANDUSE = new Set([
  "grass",
  "forest",
  "meadow",
  "recreation_ground",
  "village_green",
  "allotments",
  "orchard",
  "vineyard",
  "farmland",
  "flowerbed",
]);

/** Green as `natural=*` */
const GREEN_NATURAL = new Set(["wood", "scrub", "grassland", "heath", "tree_row"]);

/** Category of an OSM area that is not a street lane, or null when it says nothing about who uses the ground */
export function classifyArea(tags: Tags): Category | null {
  if (isUnderground(tags)) return null;

  // Gray: buildings and other structures
  if (tags.building && tags.building !== "no") return "gray";
  if (tags["building:part"]) return "gray";

  // Red: car parks on the surface (underground ones were dropped above or here)
  if (tags.amenity === "parking") return tags.parking === "underground" ? null : "red";

  // Street areas drawn as shapes: people's if they are paths or squares, cars' otherwise
  if (tags["area:highway"]) return PEOPLE_HIGHWAY.has(tags["area:highway"]) ? "yellow" : "red";
  if (tags.highway && PEOPLE_HIGHWAY.has(tags.highway)) return "yellow";
  if (tags.highway === "living_street") return carriagewayColour({ tags, nodes: [] });

  // Yellow: squares, platforms, playgrounds, sports grounds, school yards
  if (tags.place === "square") return "yellow";
  if (tags.railway === "platform") return "yellow";
  if (tags.leisure && PEOPLE_LEISURE.has(tags.leisure)) return "yellow";

  // Gray: railway land (tracks, cuttings, yards)
  if (tags.landuse === "railway") return "gray";

  // Green: parks, gardens, grass, woods, fields
  if (tags.leisure && GREEN_LEISURE.has(tags.leisure)) return "green";
  if (tags.landuse && GREEN_LANDUSE.has(tags.landuse)) return "green";
  if (tags.natural && GREEN_NATURAL.has(tags.natural)) return "green";

  return null;
}
