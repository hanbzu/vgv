import { LABELS, LEGEND_ORDER, type Category } from "src/lib/categories";
import type { Layers } from "src/lib/compose";
import { multiPolygonArea } from "src/lib/geo";

export type StatRow = { category: Category; label: string; m2: number; share: number };

/** Area and share of the study square held by each category, in CSV order */
export function computeStats(layers: Layers): StatRow[] {
  const areas = LEGEND_ORDER.map((category) => ({ category, m2: multiPolygonArea(layers[category] ?? []) }));
  const total = areas.reduce((s, a) => s + a.m2, 0) || 1;
  return areas.map((a) => ({ ...a, label: LABELS[a.category], share: a.m2 / total }));
}

/** Stat rows (CSV order) from m² per category, as kept in the monthly log */
export function statRows(m2: Partial<Record<Category, number>>): StatRow[] {
  const total = LEGEND_ORDER.reduce((s, c) => s + (m2[c] ?? 0), 0) || 1;
  return LEGEND_ORDER.map((category) => ({
    category,
    label: LABELS[category],
    m2: m2[category] ?? 0,
    share: (m2[category] ?? 0) / total,
  }));
}

/**
 * Rows with the shared (living street) area split half to cars, half to
 * people, and the shared row removed. Used for the treemap; the map and the
 * CSV keep the shared category as is.
 */
export function splitShared(rows: StatRow[]): StatRow[] {
  const shared = rows.find((r) => r.category === "shared");
  if (!shared) return rows;
  const half = (r: StatRow) => ({ ...r, m2: r.m2 + shared.m2 / 2, share: r.share + shared.share / 2 });
  return rows.filter((r) => r !== shared).map((r) => (r.category === "red" || r.category === "yellow" ? half(r) : r));
}

/** Rows without the given categories, with shares rescaled to what is left */
export function leaveOut(rows: StatRow[], categories: readonly Category[]): StatRow[] {
  const kept = rows.filter((r) => !categories.includes(r.category));
  const total = kept.reduce((s, r) => s + r.m2, 0) || 1;
  return kept.map((r) => ({ ...r, share: r.m2 / total }));
}

/** CSV text (comma-separated, one row per category) for spreadsheets */
export function toCsv(rows: StatRow[]): string {
  const quote = (s: string) => `"${s.replaceAll('"', '""')}"`;
  const lines = rows.map((r) => [r.category, quote(r.label), Math.round(r.m2), (r.share * 100).toFixed(1)].join(","));
  return ["categoria,etiqueta,m2,percentatge", ...lines].join("\n") + "\n";
}
