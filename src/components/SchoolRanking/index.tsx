import { useEffect, useRef } from "react";
import * as Plot from "@observablehq/plot";
import { addStripes, categoryFill } from "src/components/stripes";
import { LABELS, LIGHT } from "src/lib/categories";
import { rankBars, type Segment } from "src/lib/ranking";
import type { StatRow } from "src/lib/stats";
import styles from "./index.module.css";

export type School = { id: string; name: string; stats: StatRow[] };

type Props = { schools: School[]; currentId?: string; onPick?: (id: string) => void };

const WIDTH = 1100;
const ROW = 30;

const pct = (share: number) => `${Math.round(share * 100)} %`;
const ha = (v: number) => `${v.toFixed(1).replace(".", ",")} ha`;

/** Shortens a school name for the chart: "Escola La Floresta (La Floresta)" → "La Floresta", "Institut Arnau Cadell" → "Ins Arnau Cadell" */
const short = (name: string) =>
  name
    .replace(/^Escola /, "")
    .replace(/^Institut (?!Escola)/, "Ins ")
    .replace(/ \(.*\)$/, "");

/**
 * Schools ranked by the hectares reached in a 5-minute walk, one stacked bar
 * each, cut by who the ground is given to. Drawn with Observable Plot.
 * Clicking a bar picks that school.
 */
export default function SchoolRanking({ schools, currentId, onPick }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const byName = new Map(schools.map((s) => [short(s.name), s.id]));
    const { order, segments } = rankBars(schools.map((s) => ({ name: short(s.name), stats: s.stats })));
    const totals = order.map((name) => ({
      name,
      x: Math.max(...segments.filter((s) => s.name === name).map((s) => s.x1)),
    }));
    const max = Math.max(1, ...totals.map((t) => t.x));
    const left = 190;
    const right = 60;
    const pxPerHa = (WIDTH - left - right) / max;
    const current = schools.find((s) => s.id === currentId);
    const isLight = (s: Segment) => LIGHT.has(s.category);

    const plot = Plot.plot({
      width: WIDTH,
      height: Math.max(1, order.length) * ROW + 30,
      marginLeft: left,
      marginRight: right,
      marginTop: 4,
      x: { domain: [0, max], label: null },
      y: {
        domain: order,
        label: null,
        padding: 0.2,
        tickSize: 0,
        tickFormat: (name: string) => (current && short(current.name) === name ? `▸ ${name}` : name),
      },
      color: { type: "identity" },
      style: { fontFamily: "var(--font-ui)", fontSize: "12px", background: "transparent" },
      marks: [
        Plot.barX(segments, {
          x1: "x0",
          x2: "x1",
          y: "name",
          fill: (s: Segment) => categoryFill("ranking", s.category),
          stroke: "var(--color-bg)",
          strokeWidth: 1,
          title: (s: Segment) => `${s.name}\n${LABELS[s.category]}: ${ha(s.x1 - s.x0)} · ${pct(s.share)}`,
        }),
        Plot.text(segments, {
          filter: (s: Segment) => (s.x1 - s.x0) * pxPerHa > 34,
          x: (s: Segment) => (s.x0 + s.x1) / 2,
          y: "name",
          text: (s: Segment) => pct(s.share),
          fontSize: 10,
          fill: (s: Segment) => (isLight(s) ? "var(--color-text)" : "var(--color-surface)"),
          pointerEvents: "none",
        }),
        Plot.text(totals, { x: "x", y: "name", text: (t: { x: number }) => ha(t.x), dx: 6, textAnchor: "start" }),
      ],
    });

    // Plot draws the bars in data order, so each rect matches a segment
    if (onPick) {
      plot.querySelectorAll<SVGRectElement>('g[aria-label="bar"] rect').forEach((rect, i) => {
        const id = byName.get(segments[i].name);
        rect.style.cursor = "pointer";
        rect.addEventListener("click", () => id && onPick(id));
      });
    }
    addStripes(plot as SVGSVGElement, "ranking", 8);
    ref.current?.replaceChildren(plot);
    return () => plot.remove();
  }, [schools, currentId, onPick]);

  return <div ref={ref} className={styles.ranking} role="img" aria-label="Escoles per superfície a 5 minuts a peu" />;
}
