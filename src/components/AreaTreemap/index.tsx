import { useEffect, useMemo, useRef, useState } from "react";
import * as Plot from "@observablehq/plot";
import { Switch } from "@base-ui/react/switch";
import { addStripes, categoryFill } from "src/components/stripes";
import { LABELS, LIGHT, SHORT_LABELS, type Category } from "src/lib/categories";
import { leaveOut, type StatRow } from "src/lib/stats";
import { treemap, type Tile } from "src/lib/treemap";
import { WALK_MIN } from "src/lib/walk";
import styles from "./index.module.css";

type Props = { rows: StatRow[] };

const WIDTH = 380;
const HEIGHT = 260;

const m2 = new Intl.NumberFormat("ca");
/** Categories the switch leaves out: what isn't public space */
const NOT_PUBLIC: Category[] = ["gray", "closed", "residual"];

/** Hectares, one decimal, Catalan style */
const ha = (m2: number) => `${(m2 / 10_000).toFixed(1).replace(".", ",")} ha`;

const pct = (share: number) => `${(share * 100).toFixed(1).replace(".", ",")} %`;

/**
 * Share of the study area per category as a treemap (largest top-left),
 * drawn with Observable Plot, under a header with the area's size. A switch
 * (on by default) leaves out ground that isn't accessible and ground without data, so the tiles
 * split the public space. Small tiles keep only the percentage, the
 * smallest none; hovering any tile shows the full label and m².
 */
export default function AreaTreemap({ rows: allRows }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [publicOnly, setPublicOnly] = useState(true);
  const total = allRows.reduce((s, r) => s + r.m2, 0);
  const rows = useMemo(() => (publicOnly ? leaveOut(allRows, NOT_PUBLIC) : allRows), [allRows, publicOnly]);
  const shown = rows.reduce((s, r) => s + r.m2, 0);

  useEffect(() => {
    const byCategory = new Map(rows.map((r) => [r.category, r]));
    const tiles = treemap(
      rows.map((r) => ({ key: r.category, value: r.m2 })),
      WIDTH,
      HEIGHT,
    );
    const share = (t: Tile<Category>) => byCategory.get(t.key)!.share;
    const w = (t: Tile<Category>) => t.x1 - t.x0;
    const h = (t: Tile<Category>) => t.y1 - t.y0;
    const textFill = (t: Tile<Category>) => (LIGHT.has(t.key) ? "var(--color-text)" : "var(--color-surface)");

    const plot = Plot.plot({
      width: WIDTH,
      height: HEIGHT,
      margin: 0,
      x: { domain: [0, WIDTH], range: [0, WIDTH], axis: null },
      y: { domain: [0, HEIGHT], range: [0, HEIGHT], axis: null },
      color: { type: "identity" },
      style: { fontFamily: "var(--font-ui)", background: "transparent" },
      marks: [
        Plot.rect(tiles, {
          x1: "x0",
          x2: "x1",
          y1: "y0",
          y2: "y1",
          fill: (t: Tile<Category>) => categoryFill("treemap", t.key),
          stroke: "var(--color-bg)",
          strokeWidth: 2,
          title: (t: Tile<Category>) => `${LABELS[t.key]}\n${m2.format(Math.round(t.value))} m² · ${pct(share(t))}`,
        }),
        Plot.text(tiles, {
          filter: (t: Tile<Category>) => w(t) > 70 && h(t) > 38,
          x: (t: Tile<Category>) => t.x0 + 7,
          y: (t: Tile<Category>) => t.y0 + 7,
          text: (t: Tile<Category>) => `${SHORT_LABELS[t.key]}\n${pct(share(t))}`,
          textAnchor: "start",
          lineAnchor: "top",
          fontSize: 12,
          lineHeight: 1.25,
          fill: textFill,
          pointerEvents: "none",
        }),
        Plot.text(tiles, {
          filter: (t: Tile<Category>) => !(w(t) > 70 && h(t) > 38) && w(t) > 34 && h(t) > 18,
          x: (t: Tile<Category>) => t.x0 + 4,
          y: (t: Tile<Category>) => t.y0 + 4,
          text: (t: Tile<Category>) => `${Math.round(share(t) * 100)} %`,
          textAnchor: "start",
          lineAnchor: "top",
          fontSize: 10,
          fill: textFill,
          pointerEvents: "none",
        }),
      ],
    });
    addStripes(plot as SVGSVGElement, "treemap", 8);
    ref.current?.replaceChildren(plot);
    return () => plot.remove();
  }, [rows]);

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <p className={styles.total}>
          <strong>{ha(total)}</strong> a {WALK_MIN} minuts a peu
        </p>
        {publicOnly && (
          <p className={styles.public}>
            {ha(shown)} d'espai públic ({Math.round((shown / (total || 1)) * 100)} %)
          </p>
        )}
      </div>
      <div ref={ref} className={styles.treemap} role="img" aria-label="Proporció de superfície per categoria" />
      <label className={styles.toggle}>
        <Switch.Root className={styles.switch} checked={publicOnly} onCheckedChange={setPublicOnly}>
          <Switch.Thumb className={styles.thumb} />
        </Switch.Root>
        Només espai públic (sense espai no accessible ni sense dades)
      </label>
    </div>
  );
}
