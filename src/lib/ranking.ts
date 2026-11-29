import { LEGEND_ORDER, NOT_PUBLIC, type Category } from "src/lib/categories";
import { leaveOut, splitShared, type StatRow } from "src/lib/stats";

export type Segment = { name: string; category: Category; x0: number; x1: number; share: number };

/**
 * One horizontal bar per school, its length the hectares of public space
 * (cars, people and green) within the walk, cut into one segment per
 * category, with shared space split as in the treemap and each share a
 * share of that public space. Schools are ranked by hectares of red, least
 * first: more car space is worse.
 * `reach` keeps each school's whole walkable area in hectares, public or not.
 */
export function rankBars(schools: { name: string; stats: StatRow[] }[]): {
  order: string[];
  segments: Segment[];
  reach: Map<string, number>;
} {
  const segments: Segment[] = [];
  const red = new Map<string, number>();
  const reach = new Map<string, number>();
  for (const { name, stats } of schools) {
    reach.set(name, stats.reduce((s, r) => s + r.m2, 0) / 10_000);
    const rows = leaveOut(splitShared(stats), NOT_PUBLIC);
    let x = 0;
    for (const category of LEGEND_ORDER) {
      const row = rows.find((r) => r.category === category);
      if (!row || row.m2 <= 0) continue;
      const ha = row.m2 / 10_000;
      segments.push({ name, category, x0: x, x1: x + ha, share: row.share });
      x += ha;
    }
    red.set(name, rows.find((r) => r.category === "red")?.m2 ?? 0);
  }
  const order = [...red.keys()].sort((a, b) => red.get(a)! - red.get(b)!);
  return { order, segments, reach };
}
