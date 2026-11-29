/**
 * The colour categories of the map, after Christopher Alexander's
 * "pattern of yellow, green, gray, and red" (The Nature of Order).
 *
 * Besides the four colours, there are two extra categories that keep the
 * map honest instead of forcing things into a colour they don't belong to:
 * - `shared`: space cars and people share on equal terms (living streets)
 * - `residual`: land no OSM feature claims; mostly private (yards, private gardens), also vacant lots.
 *   Alexander counts it as green, but drawn green it reads as more positive than
 *   it is, so it is shown in light gray
 */
export type Category = "gray" | "red" | "shared" | "yellow" | "green" | "residual";

/**
 * Paint order, top first. Where two features overlap, the one higher in this
 * list keeps the ground (a building wins over a sidewalk that osm2streets drew
 * too wide; a road wins over the footway that crosses it).
 */
export const PRIORITY: readonly Category[] = ["gray", "red", "shared", "yellow", "green"];

/** Every category, in the order the CSV lists them */
export const LEGEND_ORDER: readonly Category[] = ["red", "shared", "yellow", "green", "residual", "gray"];

/** Short Catalan names, printed inside the treemap tiles */
export const SHORT_LABELS: Record<Category, string> = {
  red: "Cotxes",
  shared: "Compartit",
  yellow: "Persones",
  green: "Parcs",
  residual: "Privat",
  gray: "Edificis",
};

/** Full Catalan labels, shown on hover and in the CSV */
export const LABELS: Record<Category, string> = {
  red: "Vermell: cotxes",
  shared: "Compartit: zona de convivència",
  yellow: "Groc: persones",
  green: "Verd: parcs i jardins",
  residual: "Privat",
  gray: "Gris: edificis",
};

/** Categories whose colour is light enough to need dark text on top */
export const LIGHT: ReadonlySet<Category> = new Set<Category>(["yellow", "residual"]);
