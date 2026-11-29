/**
 * The colour categories of the map, after Christopher Alexander's
 * "pattern of yellow, green, gray, and red" (The Nature of Order).
 *
 * Green is living ground people can get into. Ground nobody from the street
 * can use is gray, in two shades: `gray` for buildings and railways, `closed`
 * (light gray) for open ground that is private or only to look at (plots,
 * yards, a roundabout's lawn). Besides these, two extra categories keep the
 * map honest instead of forcing things into a colour they don't belong to:
 * - `shared`: space cars and people share on equal terms (living streets)
 * - `residual`: Sense dades, ground nothing describes, outside every Catastro
 *   block (inside one it is a private plot, so gray). Mostly unmapped fields
 *   and woods. Drawn in light and dark gray stripes: it may be either
 */
export type Category = "gray" | "red" | "shared" | "yellow" | "green" | "closed" | "residual";

/**
 * Paint order, top first. Where two features overlap, the one higher in this
 * list keeps the ground (a building wins over a sidewalk that osm2streets drew
 * too wide; a road wins over the footway that crosses it). Closed ground comes
 * last: a roundabout's lawn gives way to the carriageway it overlaps.
 */
export const PRIORITY: readonly Category[] = ["gray", "red", "shared", "yellow", "green", "closed"];

/** Every category, in the order the CSV lists them */
export const LEGEND_ORDER: readonly Category[] = ["red", "shared", "yellow", "green", "residual", "closed", "gray"];

/** Short Catalan names, printed inside the treemap tiles */
export const SHORT_LABELS: Record<Category, string> = {
  red: "Cotxes",
  shared: "Compartit",
  yellow: "Persones",
  green: "Verd",
  residual: "Sense dades",
  closed: "Tancat",
  gray: "Edificis",
};

/** Full Catalan labels, shown on hover and in the CSV */
export const LABELS: Record<Category, string> = {
  red: "Cotxes",
  shared: "Zona de convivència",
  yellow: "Persones",
  green: "Verd",
  residual: "Sense dades",
  closed: "No accessible",
  gray: "Edificis i vies",
};

/** Categories drawn as two-colour diagonal stripes: the CSS colour variables of each stripe */
export const STRIPES: Partial<Record<Category, readonly [string, string]>> = {
  shared: ["--color-cat-red", "--color-cat-yellow"],
  residual: ["--color-cat-gray", "--color-cat-closed"],
};

/** Categories that aren't public space: what the treemap's switch and the ranking leave out */
export const NOT_PUBLIC: readonly Category[] = ["gray", "closed", "residual"];

/** Categories whose colour is light enough to need dark text on top (all but red) */
export const LIGHT: ReadonlySet<Category> = new Set<Category>(["yellow", "green", "closed", "residual", "gray"]);
