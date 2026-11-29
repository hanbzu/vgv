export type TreemapItem<K> = { key: K; value: number };
export type Tile<K> = TreemapItem<K> & { x0: number; y0: number; x1: number; y1: number };

/**
 * A one-level treemap layout (binary split). Items are sorted largest first,
 * then repeatedly split into two groups of about equal total, cutting the
 * longer side of the box; the larger group goes left or on top, so the biggest
 * tiles end up top-left. Empty items are dropped.
 *
 *   ┌──────────┬─────┐
 *   │          │  b  │
 *   │    a     ├──┬──┤
 *   │          │c │d │
 *   └──────────┴──┴──┘
 */
export function treemap<K>(items: TreemapItem<K>[], width: number, height: number): Tile<K>[] {
  const sorted = items.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const tiles: Tile<K>[] = [];
  split(sorted, 0, 0, width, height, tiles);
  return tiles;
}

/** Lays out `items` in the box (x0,y0)–(x1,y1), appending to `out` */
function split<K>(items: TreemapItem<K>[], x0: number, y0: number, x1: number, y1: number, out: Tile<K>[]) {
  if (items.length === 0) return;
  if (items.length === 1) {
    out.push({ ...items[0], x0, y0, x1, y1 });
    return;
  }
  const total = items.reduce((s, d) => s + d.value, 0);
  // First index where the running sum passes half; keep at least one item per side
  let k = 1;
  let sum = items[0].value;
  while (k < items.length - 1 && sum + items[k].value / 2 < total / 2) sum += items[k++].value;
  const share = sum / total;
  if (x1 - x0 >= y1 - y0) {
    const xm = x0 + (x1 - x0) * share;
    split(items.slice(0, k), x0, y0, xm, y1, out);
    split(items.slice(k), xm, y0, x1, y1, out);
  } else {
    const ym = y0 + (y1 - y0) * share;
    split(items.slice(0, k), x0, y0, x1, ym, out);
    split(items.slice(k), x0, ym, x1, y1, out);
  }
}
